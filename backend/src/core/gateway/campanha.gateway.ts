import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type {
  CampanhaEstadoAlteradaDto,
  CampanhaAcessoAlteradoDto,
  CampanhaInventarioAlteradoDto,
  CampanhaMembroEntradaDto,
  CampanhaMembroPapelAlteradoDto,
} from '@contratados-rpg/shared/dtos/campanha';
import type { CalendarioAlteradoDto } from '@contratados-rpg/shared/dtos/calendario';
import type { CenaAlteradaDto, CenaDocumentoAlteradoDto } from '@contratados-rpg/shared/dtos/cena';
import type {
  DocumentoBibliotecaAlteradaDto,
  DocumentoLeitoresDto,
  DocumentoOrganizacaoAlteradaDto,
} from '@contratados-rpg/shared/dtos/documento';
import {
  CenaStatusEnum,
  RolagemVisibilidadeEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoOrganizacaoEnum,
} from '@contratados-rpg/shared/enums';
import type {
  FichaAcessoRevogadoDto,
  FichaAlteradaDto,
  FichaCampanhaRecortesAlteradosDto,
  FichaCriadaDto,
  FichaResumoDto,
  FichaCampanhaRemovidaDto,
  FichaVisibilidadeAlteradaDto,
} from '@contratados-rpg/shared/dtos/ficha';
import type {
  EncontroAlteradoDto,
  EncontroIniciativaPedidoDto,
} from '@contratados-rpg/shared/dtos/encontro';
import type {
  RolagemExcluidaDto,
  RolagemResumoDto,
  RolagemRecortesAlteradosDto,
  RolagemFichaRecortesInvalidarDto,
} from '@contratados-rpg/shared/dtos/rolagem';
import type {
  PaginaCadernoEsquadraoAlteradaDto,
  PaginaCadernoResumoDto,
} from '@contratados-rpg/shared/dtos/pagina-caderno';
import { QUADRO_PRESENCA_TAMANHO_MAXIMO } from '@contratados-rpg/shared/validators';
import type {
  QuadroAudienciaInternoDto,
  QuadroCategoriaEventoDto,
  QuadroPresencaEnviarDto,
  QuadroPresencaPedirDto,
  QuadroPresencaRecebidaDto,
  QuadroEventoNomeInternoDto,
  QuadroFioEventoDto,
  QuadroItemEventoDto,
  QuadroLugarEventoDto,
  QuadroRemocaoEventoDto,
  QuadroZonaEventoDto,
} from '@contratados-rpg/shared/dtos/quadro';
import type { Server, Socket } from 'socket.io';
import type { JwtPayload } from '../session/jwt-payload.interface';
import { AvisosInternos } from './avisos-internos';
import { obterUsuarioConexao } from './conexao';
import {
  consumirEnvio,
  criarQuadroPresencaConexao,
  type QuadroPresencaConexao,
} from './quadro-presenca-conexao';
import {
  salaCampanha,
  salaCampanhaEspectador,
  salaCampanhaMestre,
  salaCampanhaUsuario,
  salaFicha,
} from './salas';
import { salaFichaAgente, salaFichaAgenteLeitura } from './salas-ficha-agente';

/**
 * Gateway de tempo real **broadcast-only** (SYSTEM.SPEC §9, proibição #25): nenhuma escrita entra
 * por aqui — toda mutação passa por REST (guards + validação + motor de regras) e a service emite
 * o evento **após** salvar. O gateway só faz três coisas:
 *
 * 1. **Handshake autenticado** — valida o JWT na conexão com o **mesmo mecanismo do Passport**
 *    (`JwtService` configurado com o `JWT_SECRETO`, o mesmo segredo que a `JwtStrategy` verifica —
 *    nada de segundo validador). Sem token válido, o socket é desconectado.
 * 2. **Emissão** dos eventos de negócio (`ficha:alterada`, `ficha:criada`, `membro:entrou`),
 *    chamada pelas services após a mutação.
 * 3. **Presença do quadro de investigação** (`quadro:presenca`, quadro-06) — efêmera, retransmitida
 *    sem decodificar o conteúdo, com a identidade acrescentada pelo servidor.
 *
 * Quem entra em cada sala é decidido no módulo dono, que tem o próprio gateway nesta mesma conexão
 * (`FichaGateway`, `CampanhaSalaGateway`, `DocumentoGateway`, `FichaAgenteGateway`). Este não conhece
 * módulo nenhum: quando algo daqui interessa a outro módulo, sai um aviso pelo `AvisosInternos`.
 *
 * A origem do Socket.IO é travada em `APP_FRONTEND_ORIGEM` pelo `WsIoAdapter` (§10.6).
 */
@WebSocketGateway()
export class CampanhaGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private readonly servidor!: Server;
  private readonly geracaoRecortesRolagem = new Map<number, number>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly avisosInternos: AvisosInternos,
  ) {}

  /**
   * Handshake autenticado (§9): valida o JWT enviado no `auth.token` (ou no header
   * `Authorization: Bearer`) e guarda o payload em `socket.data`. Token ausente/inválido →
   * o socket é desconectado imediatamente.
   */
  handleConnection(cliente: Socket): void {
    const usuario = this.autenticarHandshake(cliente);
    if (!usuario) {
      cliente.disconnect(true);
      return;
    }
    this.definirUsuario(cliente, usuario);
  }

  /**
   * Socket caiu (aba fechada, rede, deploy): a presença de leitura dele sai do retrato sem depender
   * do cliente avisar (m9-09) — senão ficaria "lendo" para sempre.
   */
  handleDisconnect(cliente: Socket): void {
    this.anunciarSaidaDoQuadro(cliente);
    void this.avisosInternos.avisar('conexaoSaiu', { conexaoId: cliente.id, campanhaId: null });
  }

  /**
   * Presença no quadro dos jogadores (quadro-06): mão, item segurado e fio puxado. Nada é gravado
   * nem decodificado — `presenca` segue como veio, e quem recebe confere o formato. A **identidade**
   * é a do servidor: o usuário do token e o papel das salas em que o socket está (ingressadas por
   * `campanha:entrar`). Espectador não emite. Com `apenasMestre`, a mão está num item "Só eu vejo":
   * o conteúdo vai ao mestre, e aos demais só o sinal de que a pessoa continua ali.
   */
  @SubscribeMessage('quadro:presenca')
  retransmitirPresencaQuadro(
    @ConnectedSocket() cliente: Socket,
    @MessageBody() dto: QuadroPresencaEnviarDto,
  ): void {
    const usuario = obterUsuarioConexao(cliente);
    const campanhaId = dto?.campanhaId;
    if (!usuario || !cliente.rooms.has(salaCampanha(campanhaId))) {
      return;
    }
    const presenca = dto.presenca ?? null;
    const conexao = this.obterPresencaDaConexao(cliente);
    if (presenca) {
      if (!consumirEnvio(conexao, Date.now())) return;
      if (JSON.stringify(presenca).length > QUADRO_PRESENCA_TAMANHO_MAXIMO) return;
      conexao.campanhas.add(campanhaId);
    } else if (!conexao.campanhas.delete(campanhaId)) {
      // A saída não conta no limite (perdê-la deixaria a mão na tela), mas só vale uma por anúncio.
      return;
    }
    const evento: QuadroPresencaRecebidaDto = {
      campanhaId,
      conexaoId: cliente.id,
      usuarioId: usuario.sub,
      papel: cliente.rooms.has(salaCampanhaMestre(campanhaId))
        ? TipoCampanhaMembroPapelEnum.MESTRE
        : TipoCampanhaMembroPapelEnum.JOGADOR,
      presenca,
    };
    const mesa = [salaCampanha(campanhaId), salaCampanhaEspectador(campanhaId)];
    if (!presenca || dto.apenasMestre !== true) {
      cliente.to(mesa).emit('quadro:presenca', evento);
      return;
    }
    const mestre = salaCampanhaMestre(campanhaId);
    cliente.to(mestre).emit('quadro:presenca', { ...evento, privada: true });
    cliente
      .to(mesa)
      .except(mestre)
      .emit('quadro:presenca', { ...evento, presenca: null, privada: true });
  }

  /** Quem chega ao quadro (inclusive o espectador) pede que os presentes se anunciem. */
  @SubscribeMessage('quadro:presenca-pedir')
  pedirPresencaQuadro(
    @ConnectedSocket() cliente: Socket,
    @MessageBody() dto: QuadroPresencaPedirDto,
  ): void {
    const campanhaId = dto?.campanhaId;
    const naSala =
      cliente.rooms.has(salaCampanha(campanhaId)) ||
      cliente.rooms.has(salaCampanhaEspectador(campanhaId));
    if (!obterUsuarioConexao(cliente) || !naSala) {
      return;
    }
    if (!consumirEnvio(this.obterPresencaDaConexao(cliente), Date.now())) {
      return;
    }
    cliente.to(salaCampanha(campanhaId)).emit('quadro:presenca-pedida', { campanhaId });
  }

  /** A conexão caiu, saiu da campanha ou perdeu o acesso: a mão dela sai da tela dos outros. */
  anunciarSaidaDoQuadro(
    cliente: { readonly id: string; readonly data: unknown },
    apenasCampanhaId?: number,
  ): void {
    const dados = cliente.data as { usuario?: JwtPayload; quadroPresenca?: QuadroPresencaConexao };
    const conexao = dados.quadroPresenca;
    if (!conexao || !dados.usuario) {
      return;
    }
    for (const campanhaId of [...conexao.campanhas]) {
      if (apenasCampanhaId !== undefined && campanhaId !== apenasCampanhaId) continue;
      conexao.campanhas.delete(campanhaId);
      const evento: QuadroPresencaRecebidaDto = {
        campanhaId,
        conexaoId: cliente.id,
        usuarioId: dados.usuario.sub,
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        presenca: null,
      };
      this.servidor
        .to([salaCampanha(campanhaId), salaCampanhaEspectador(campanhaId)])
        .emit('quadro:presenca', evento);
    }
  }

  private obterPresencaDaConexao(cliente: Socket): QuadroPresencaConexao {
    const dados = cliente.data as { quadroPresenca?: QuadroPresencaConexao };
    dados.quadroPresenca ??= criarQuadroPresencaConexao(Date.now());
    return dados.quadroPresenca;
  }

  /**
   * Emite `ficha:alterada` na sala `ficha:<id>` (§9), depois de a alteração ser persistida, e avisa os
   * módulos inscritos. O `emit()` é um só para a sala, que tem quem edita e quem só visualiza, então a
   * `FichaService` manda a ficha **sem** os `CAMPOS_PRIVADOS_FICHA` (m3-50), até para dono e mestre, que
   * recuperam o valor pelo REST.
   */
  emitirFichaAlterada(ficha: FichaAlteradaDto): void {
    this.servidor.to(salaFicha(ficha.id)).emit('ficha:alterada', ficha);
    this.avisarFichaMudou(ficha);
  }

  /** Avisa que os números de uma ficha mudaram, também na 5.0.0, que tem o próprio evento. */
  avisarFichaMudou(ficha: { readonly id: number; readonly campanhaId: number | null }): void {
    void this.avisosInternos.avisar('fichaMudou', { id: ficha.id, campanhaId: ficha.campanhaId });
  }

  /** A service dona decide os recortes; o gateway só transporta o invalidador mínimo. */
  emitirFichaRecortesAlterados(evento: FichaCampanhaRecortesAlteradosDto): void {
    this.servidor.to(salaCampanha(evento.campanhaId)).emit('ficha:recortes-alterados', evento);
  }

  /**
   * Avisa a campanha que uma ficha saiu dela (`ficha:removida-da-campanha`) — o cliente refaz o GET
   * autorizado e a ficha some do Esquadrão. Payload só com o `campanhaId` (sem `fichaId`, que
   * identificaria uma ficha oculta ou criatura não revelada — fix-ficha-oculta-eventos-campanha):
   * vale para qualquer tipo de ficha, sem carregar identidade para a sala ampla.
   */
  emitirFichaRemovidaDaCampanha(evento: FichaCampanhaRemovidaDto): void {
    this.servidor
      .to(salaCampanha(evento.campanhaId))
      .emit('ficha:removida-da-campanha', evento);
  }

  /**
   * Invalida o recorte de fichas de toda a campanha após uma mudança real de visibilidade. O
   * cliente refaz o GET autorizado; o evento não informa se a ficha foi ocultada ou exibida, nem
   * qual ficha foi (sem `fichaId` — fix-ficha-oculta-eventos-campanha).
   */
  emitirFichaVisibilidadeAlterada(evento: FichaVisibilidadeAlteradaDto): void {
    this.servidor
      .to(salaCampanha(evento.campanhaId))
      .emit('ficha:visibilidade-alterada', evento);
  }

  /**
   * Emite `ficha:criada` na sala `campanha:<id>` (§9). Chamado pela `FichaService` após a ficha
   * ser persistida ou atribuída — os membros conectados à campanha veem a nova ficha aparecer.
   * **Só para ficha de JOGADOR visível**: a service decide (`emitirFichaEntrouNaCampanha`) e troca
   * ficha oculta ou criatura/NPC pelo invalidador sem identidade `ficha:recortes-alterados`; o
   * gateway só transporta o que recebe (fix-ficha-oculta-eventos-campanha).
   *
   * O payload é só o **resumo** (`FichaResumoDto` — o mesmo recorte da listagem, §10.4), **nunca o
   * `dados`**: a sala `campanha:<id>` inclui qualquer membro, mas a visualização do documento da ficha
   * é mais restrita (§14 — dono/mestre/concessão). Emitir o `dados` completo aqui vazaria a ficha a
   * um membro que o REST (`recuperarFicha`) negaria — o conteúdo continua atrás do endpoint gateado
   * pela §14. (o gateway não relaxa a permissão — proibição #28.)
   *
   * **Ficha solta no acervo (m3-28)**: `campanhaId === null` não tem sala — no-op (nenhum membro de
   * campanha está esperando essa ficha). `campanhaNome` fica sempre `null` aqui — quem recebe o
   * evento já está dentro da própria sala da campanha, não precisa do nome dela.
   */
  emitirFichaCriada(ficha: FichaCriadaDto): void {
    if (ficha.campanhaId === null) {
      return;
    }
    const resumo: FichaResumoDto = {
      id: ficha.id,
      campanhaId: ficha.campanhaId,
      campanhaNome: null,
      usuarioId: ficha.usuarioId,
      nome: ficha.nome,
      cor: ficha.cor,
      imagemUrl: ficha.imagemUrl,
      classe: ficha.dados.classe,
      arquetipo: ficha.dados.arquetipo,
      nivel: ficha.dados.nivel,
      vidaAtual: ficha.dados.estado.vidaAtual,
      vidaMaxima: ficha.dados.estado.vidaMaxima,
      energiaAtual: ficha.dados.estado.energiaAtual,
      energiaMaxima: ficha.dados.estado.energiaMaxima,
      morrendo: ficha.dados.estado.morrendo ?? false,
      machucado: ficha.dados.estado.machucado ?? false,
      inconsciente: ficha.dados.estado.inconsciente ?? false,
    };
    this.servidor.to(salaCampanha(ficha.campanhaId)).emit('ficha:criada', resumo);
  }

  /**
   * Emite `membro:entrou` na sala `campanha:<id>` (§9). Chamado por `CampanhaService.entrarCampanha`
   * após o vínculo ser criado — os membros conectados veem o novo integrante entrar.
   */
  emitirMembroEntrou(evento: CampanhaMembroEntradaDto): void {
    this.servidor.to(salaCampanha(evento.campanhaId)).emit('membro:entrou', evento);
  }

  /**
   * Emite `campanha:estado-alterado` na sala `campanha:<id>` (§ inventário de esquadrão).
   * Chamado por `CampanhaService.alterarEstado` após a mutação ser persistida — os membros
   * conectados veem o estado Na Base/Em Missão mudar em tempo real.
   */
  emitirEstadoAlterado(evento: CampanhaEstadoAlteradaDto): void {
    this.servidor.to(salaCampanha(evento.id)).emit('campanha:estado-alterado', evento);
  }

  /**
   * Emite `campanha:inventario-alterado` na sala `campanha:<id>` — sem payload de dados (o
   * cliente sempre refaz `GET /campanha/:id/inventario`, mesmo padrão dos demais broadcasts).
   * Chamado pelas mutações de `CampanhaService` e pelas rotas de transferência de `FichaService`
   * (Task 3) após persistir.
   */
  emitirInventarioAlterado(evento: CampanhaInventarioAlteradoDto): void {
    this.servidor.to(salaCampanha(evento.campanhaId)).emit('campanha:inventario-alterado', evento);
  }

  /**
   * Emite `ficha:acesso-revogado` na sala `ficha:<id>` (m3-51, item 27 — "revogar acesso expulsa").
   * Chamado por `FichaService.revogarAcesso` após a revogação ser persistida. Mesmo `emit()` único
   * pra sala inteira dos demais broadcasts (proibição de distinguir por socket) — o cliente é quem
   * decide reagir: `TempoRealService`/`visualizar.page.ts` só redirecionam para fora da tela quando
   * `evento.usuarioId` bate com o usuário autenticado **e** ele não é dono/mestre (que nunca perdem
   * acesso por esta via).
   */
  emitirAcessoRevogado(evento: FichaAcessoRevogadoDto): void {
    this.servidor.to(this.salasDaFicha(evento.fichaId)).emit('ficha:acesso-revogado', evento);
  }

  /**
   * Remove das fichas os sockets do usuário cujo acesso acabou de ser revogado pela service.
   * `RemoteSocket.leave` é síncrono (`void`) — só a busca dos sockets é assíncrona (P-077).
   */
  async expulsarUsuarioDaFicha(evento: FichaAcessoRevogadoDto): Promise<void> {
    const salas = this.salasDaFicha(evento.fichaId);
    const sockets = await this.servidor.in(salas).fetchSockets();
    for (const socket of sockets) {
      if ((socket.data as { usuario?: JwtPayload }).usuario?.sub !== evento.usuarioId) continue;
      for (const sala of salas) socket.leave(sala);
    }
  }

  /**
   * Aplica ao socket o papel já persistido pela service, sem reproduzir a autorização de domínio.
   * Sai de todas as salas de papel e entra só nas do papel novo (nenhuma quando `papel` é `null`).
   * A presença de leitura desse usuário na campanha é limpa (m9-09): o recorte do que ele pode ler
   * pode ter mudado, e o cliente volta ao retrato quando informar de novo.
   * Após recalibrar, avisa somente as conexões afetadas com `campanha:acesso-alterado`, inclusive
   * na revogação: sair da sala não invalida sozinho o conteúdo que o cliente já carregou.
   * `RemoteSocket.join`/`leave` são síncronos (`void`) — só `fetchSockets` é assíncrono (P-077).
   */
  async recalibrarSalasCampanhaUsuario(dto: {
    readonly campanhaId: number;
    readonly usuarioId: number;
    readonly papel: TipoCampanhaMembroPapelEnum | null;
  }): Promise<void> {
    const salas = [
      salaCampanha(dto.campanhaId),
      salaCampanhaMestre(dto.campanhaId),
      salaCampanhaEspectador(dto.campanhaId),
      salaCampanhaUsuario(dto.campanhaId, dto.usuarioId),
    ];
    const sockets = await this.servidor.in(salas).fetchSockets();
    for (const socket of sockets) {
      if ((socket.data as { usuario?: JwtPayload }).usuario?.sub !== dto.usuarioId) continue;
      this.anunciarSaidaDoQuadro(socket, dto.campanhaId);
      salas.forEach((sala) => socket.leave(sala));
      if (dto.papel !== null) {
        socket.join(
          dto.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR
            ? salaCampanhaEspectador(dto.campanhaId)
            : salaCampanha(dto.campanhaId),
        );
        if (dto.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
          socket.join(salaCampanhaMestre(dto.campanhaId));
        }
        if (dto.papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR) {
          socket.join(salaCampanhaUsuario(dto.campanhaId, dto.usuarioId));
        }
      }
      const evento: CampanhaAcessoAlteradoDto = { campanhaId: dto.campanhaId };
      socket.emit("campanha:acesso-alterado", evento);
    }
    await this.avisosInternos.avisar('acessoMudou', {
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioId,
    });
    this.emitirRolagemRecortesAlterados({ campanhaId: dto.campanhaId });
  }

  /** Propaga a criação já persistida de uma página colaborativa à campanha. */
  emitirPaginaEsquadraoCriada(pagina: PaginaCadernoResumoDto): void {
    this.servidor.to(salaCampanha(pagina.campanhaId)).emit('caderno-esquadrao:pagina-criada', pagina);
  }

  /** Propaga uma atualização CRDT já persistida; escrita nunca entra pelo gateway. */
  emitirPaginaEsquadraoAlterada(evento: PaginaCadernoEsquadraoAlteradaDto): void {
    this.servidor.to(salaCampanha(evento.campanhaId)).emit('caderno-esquadrao:alterado', evento);
  }

  /** Invalida a página removida para os membros que mantêm a lista aberta. */
  emitirPaginaEsquadraoExcluida(evento: { readonly campanhaId: number; readonly paginaId: number }): void {
    this.servidor
      .to(salaCampanha(evento.campanhaId))
      .emit('caderno-esquadrao:pagina-excluida', evento);
  }

  /**
   * Emite `rolagem:registrada` (m3-27; m3-27 correção). Chamado por `RolagemService.registrarRolagem`
   * e `registrarRolagemAvulso` após a rolagem ser persistida, com **qualquer visibilidade** — quem
   * recebe o evento depende da sala escolhida abaixo, nunca de um filtro dentro do `emit()` (o
   * `emit()` continua único pra sala inteira, sem distinguir socket por permissão).
   *
   * **`PUBLICA`, com campanha (m3-77/m8-02)**: emite em `campanha:<id>` e `campanha:<id>:espectador`
   * — quem tem a ficha aberta por lá já entra também nessa sala (`CampanhaSalaGateway.entrar`,
   * `visualizar.page.ts`/`visualizar-criatura.page.ts`), então emitir de novo em `ficha:<id>`
   * entregaria o mesmo evento duas vezes a quem está nas duas salas ao mesmo tempo (ex.:
   * `campanha/detalhe`). **`PUBLICA`, ficha solta (m3-28)**: `campanhaId === null` não tem sala de
   * campanha — a ficha aberta em `/fichas/:id` só está em `ficha:<id>` (`FichaGateway.entrar`, sempre
   * ingressada), então é essa sala que recebe o evento; sem `fichaId` (rolagem de combatente
   * avulso) não há sala nenhuma — no-op.
   *
   * Na campanha, PUBLICA usa o callback autorizado por observador; nenhuma sala recebe o original.
   *
   * **`PRIVADA` (correção)**: broadcastar para a sala cheia vazaria o conteúdo a jogadores que não
   * deveriam vê-la (§14 — só autor e mestre enxergam uma `PRIVADA`, `RolagemRepository.
   * listarPorCampanha`). O autor já a recebe pela resposta REST do próprio POST; falta o mestre, que
   * hoje só descobria no próximo refresh do feed. Em vez de filtrar por socket, emite só na sala
   * `campanha:<id>:mestre` (ingressada só por quem entrou como `MESTRE`, ver `CampanhaSalaGateway.entrar`) —
   * jogador e espectador nunca a recebem. `campanhaId === null` (ficha solta) não tem essa sala:
   * uma `PRIVADA` avulsa não tem mestre de campanha para notificar — no-op, como antes.
   */
  async emitirRolagemRegistrada(
    rolagem: RolagemResumoDto,
    montarParaUsuario: (usuario: JwtPayload) => Promise<RolagemResumoDto>,
  ): Promise<void> {
    if (rolagem.campanhaId === null) {
      if (rolagem.visibilidade === RolagemVisibilidadeEnum.PUBLICA && rolagem.fichaId !== null) {
        this.servidor.to(salaFicha(rolagem.fichaId)).emit('rolagem:registrada', rolagem);
      }
      return;
    }
    if (rolagem.visibilidade === RolagemVisibilidadeEnum.PUBLICA) {
      await this.emitirRolagemPorUsuario(rolagem.campanhaId, 'rolagem:registrada', montarParaUsuario);
      return;
    }
    this.servidor.to(salaCampanhaMestre(rolagem.campanhaId)).emit('rolagem:registrada', rolagem);
  }

  /**
   * Emite `rolagem:excluida` (soft delete por `ADMIN`) na mesma sala que `emitirRolagemRegistrada`
   * usaria para a rolagem: `PUBLICA` por observador da campanha + espectador (ou `ficha:<id>`
   * para ficha solta), `PRIVADA` só na sala do mestre. O callback reserva também o fichaId.
   * Broadcast-only: a service chama depois de persistir.
   */
  async emitirRolagemExcluida(
    rolagem: RolagemExcluidaDto,
    montarParaUsuario: (usuario: JwtPayload) => Promise<RolagemExcluidaDto>,
  ): Promise<void> {
    if (rolagem.campanhaId === null) {
      if (rolagem.visibilidade === RolagemVisibilidadeEnum.PUBLICA && rolagem.fichaId !== null) {
        this.servidor.to(salaFicha(rolagem.fichaId)).emit('rolagem:excluida', rolagem);
      }
      return;
    }
    if (rolagem.visibilidade === RolagemVisibilidadeEnum.PUBLICA) {
      await this.emitirRolagemPorUsuario(rolagem.campanhaId, 'rolagem:excluida', montarParaUsuario);
      return;
    }
    this.servidor.to(salaCampanhaMestre(rolagem.campanhaId)).emit('rolagem:excluida', rolagem);
  }

  /** Invalidador público sem fichaId; alcança também o feed do espectador. */
  emitirRolagemRecortesAlterados(evento: RolagemRecortesAlteradosDto): void {
    this.geracaoRecortesRolagem.set(
      evento.campanhaId, (this.geracaoRecortesRolagem.get(evento.campanhaId) ?? 0) + 1,
    );
    this.servidor.to([salaCampanha(evento.campanhaId), salaCampanhaEspectador(evento.campanhaId)])
      .emit('rolagem:recortes-alterados', evento);
  }

  /** Avisa que mudou quem pode ver a ficha. Termina quando os módulos inscritos terminam. */
  async avisarFichaMudouDeRecorte(dto: RolagemFichaRecortesInvalidarDto): Promise<void> {
    await this.avisosInternos.avisar('fichaMudouDeRecorte', dto);
  }

  private async emitirRolagemPorUsuario<T extends RolagemResumoDto | RolagemExcluidaDto>(
    campanhaId: number,
    evento: 'rolagem:registrada' | 'rolagem:excluida',
    montarParaUsuario: (usuario: JwtPayload) => Promise<T>,
  ): Promise<void> {
    const sockets = await this.servidor
      .in([salaCampanha(campanhaId), salaCampanhaEspectador(campanhaId)]).fetchSockets();
    const porUsuario = new Map<number, { geracao: number; recorte: T }>();
    for (const socket of sockets) {
      const usuario = (socket.data as { usuario?: JwtPayload }).usuario;
      if (!usuario) continue;
      while (true) {
        const geracao = this.geracaoRecortesRolagem.get(campanhaId) ?? 0;
        const memorizado = porUsuario.get(usuario.sub);
        let recorte = memorizado?.geracao === geracao ? memorizado.recorte : undefined;
        if (recorte) {
          socket.emit(evento, recorte);
          break;
        }
        try {
          recorte = await montarParaUsuario(usuario);
        } catch {
          // Recorte negado: não transmite o original nem interrompe os outros membros.
          break;
        }
        // Uma ocultação pode ter ocorrido durante a consulta de permissão. Reavalia antes
        // de emitir e antes de reutilizar o cache em outra aba do mesmo observador.
        if (geracao !== (this.geracaoRecortesRolagem.get(campanhaId) ?? 0)) continue;
        porUsuario.set(usuario.sub, { geracao, recorte });
        socket.emit(evento, recorte);
        break;
      }
    }
  }

  /**
   * Emite `campanha:membro-papel-alterado` na sala `campanha:<id>` (m8-02). Chamado por
   * `CampanhaService.alterarPapelMembro` após a mutação ser persistida — os membros conectados
   * (mestre/jogador) recarregam a lista de membros. Não alcança a sala do espectador: papel de
   * membro é dado de gestão, fora do recorte dele (decisão de produto #4).
   */
  emitirPapelMembroAlterado(evento: CampanhaMembroPapelAlteradoDto): void {
    this.servidor.to(salaCampanha(evento.campanhaId)).emit('campanha:membro-papel-alterado', evento);
  }

  /**
   * Emite `encontro:alterado` na sala `campanha:<id>` **e** na sala do espectador (m8-05), **um
   * payload por usuário** (m7-06).
   *
   * Diferente dos outros eventos, este não pode ser um `emit` único para a sala: o estado do
   * encontro carrega Vida, defesas e log de criaturas que o mestre talvez ainda não tenha revelado,
   * e a sala mistura mestre e jogadores. Então o gateway percorre os sockets, pergunta à
   * `EncontroService` (a dona da regra §14) qual é o recorte daquele usuário e emite socket a
   * socket. O resultado é memorizado por usuário — quem está com duas abas abertas custa uma
   * montagem só.
   *
   * `campanha:<id>:espectador` entra na varredura pelo mesmo motivo de `emitirRolagemRegistrada`
   * (m8-02): é a sala de quem entrou com o convite de espectador. O recorte por usuário acima já
   * cobre a segurança — depois do fix de `montarEstadoParaUsuario` para `ESPECTADOR` (m8-05), o
   * socket de um espectador real recebe o mesmo resultado (fichas visíveis vazio) que
   * `EncontroService.recuperarEncontroAtivoParaEspectador` já devolve pelo REST.
   *
   * Continua **broadcast-only**: nada entra por aqui, a service chama depois de persistir.
   */
  async emitirEncontroAlterado(
    campanhaId: number,
    montarParaUsuario: (usuario: JwtPayload) => Promise<EncontroAlteradoDto['encontro']>,
  ): Promise<void> {
    const sockets = await this.servidor
      .in([salaCampanha(campanhaId), salaCampanhaEspectador(campanhaId)])
      .fetchSockets();
    const porUsuario = new Map<number, EncontroAlteradoDto['encontro']>();
    for (const socket of sockets) {
      const usuario = (socket.data as { usuario?: JwtPayload }).usuario;
      if (!usuario) {
        continue;
      }
      let encontro = porUsuario.get(usuario.sub);
      if (!encontro) {
        try {
          encontro = await montarParaUsuario(usuario);
        } catch {
          // Recorte recusado — quem perdeu o vínculo com a campanha entre o `join` e a emissão, ou
          // quem não é mestre diante do encontro de uma cena `PLANEJADA` (trava anti-vazamento,
          // m7-22): não recebe o evento, e o resto da sala não é penalizado por isso.
          continue;
        }
        porUsuario.set(usuario.sub, encontro);
      }
      socket.emit('encontro:alterado', { encontro } satisfies EncontroAlteradoDto);
    }
  }

  /**
   * Emite `cena:alterada` (m7-22) depois de uma mutação de cena já persistida. A sala depende do
   * status, pelo mesmo raciocínio de visibilidade de `emitirRolagemRegistrada`: cena `PLANEJADA` é
   * exclusiva do mestre (trava anti-vazamento, decisão #7 do milestone) e vai só para
   * `campanha:<id>:mestre`; `ATIVA`/`ENCERRADA` vão para a sala cheia e a do espectador, que tem a
   * mesma visão read-only do jogador (m8-05). O payload é o resumo — nada do encontro, que segue
   * pelo `encontro:alterado` com o recorte por usuário.
   */
  emitirCenaAlterada(evento: CenaAlteradaDto): void {
    const salas =
      evento.cena.status === CenaStatusEnum.PLANEJADA
        ? [salaCampanhaMestre(evento.campanhaId)]
        : [salaCampanha(evento.campanhaId), salaCampanhaEspectador(evento.campanhaId)];
    this.servidor.to(salas).emit('cena:alterada', evento);
  }

  /**
   * Emite `calendario:alterado` depois de uma mutação do calendário já persistida. Invalidador SEM
   * dados: só avisa e cada cliente refaz o GET no próprio recorte. O que nunca foi visível à mesa —
   * criar, alterar ou remover um acontecimento **oculto**, ou um anexo preso a ele — vai só para
   * `campanha:<id>:mestre`; ocultar e revelar vão à sala cheia, pois jogadores precisam largar ou
   * passar a ver o acontecimento. Quem decide `visivelParaMesa` é a `CalendarioService`.
   */
  emitirCalendarioAlterado(evento: CalendarioAlteradoDto, visivelParaMesa: boolean): void {
    const salas = visivelParaMesa
      ? [salaCampanha(evento.campanhaId), salaCampanhaEspectador(evento.campanhaId)]
      : [salaCampanhaMestre(evento.campanhaId)];
    this.servidor.to(salas).emit('calendario:alterado', evento);
  }

  /**
   * Emite `documento:alterado` (m9-02) depois de uma mutação da biblioteca já persistida. Trava
   * anti-vazamento no molde de `emitirCenaAlterada`: o que nunca foi visível à mesa — criar, alterar
   * ou remover um documento **oculto** — vai só para `campanha:<id>:mestre`; o que a mesa vê ou via
   * (revelar, ocultar, alterar ou remover um revelado, reordenar) vai para a sala cheia e a do
   * espectador, que lê o revelado como o jogador. Quem decide `visivelParaMesa` é a
   * `DocumentoService`; o payload nunca carrega título, conteúdo nem `imagemUrl`.
   */
  emitirDocumentoAlterado(evento: DocumentoBibliotecaAlteradaDto, visivelParaMesa: boolean): void {
    const salas = visivelParaMesa
      ? [salaCampanha(evento.campanhaId), salaCampanhaEspectador(evento.campanhaId)]
      : [salaCampanhaMestre(evento.campanhaId)];
    this.servidor.to(salas).emit('documento:alterado', evento);
  }

  /**
   * Emite `documento:organizacao-alterada` depois de uma mutação nas pastas da Biblioteca já
   * persistida. Dataless: só avisa que a organização do cargo mudou. A do `MESTRE` vai só para
   * `campanha:<id>:mestre`; a do `JOGADOR` vai a jogadores e espectadores e **nunca** ao mestre —
   * `campanha:<id>` também contém o mestre, por isso a sala dele é excluída com `except`.
   */
  emitirDocumentoOrganizacaoAlterada(evento: DocumentoOrganizacaoAlteradaDto): void {
    if (evento.organizacao === TipoDocumentoOrganizacaoEnum.MESTRE) {
      this.servidor
        .to(salaCampanhaMestre(evento.campanhaId))
        .emit('documento:organizacao-alterada', evento);
      return;
    }
    this.servidor
      .to([salaCampanha(evento.campanhaId), salaCampanhaEspectador(evento.campanhaId)])
      .except(salaCampanhaMestre(evento.campanhaId))
      .emit('documento:organizacao-alterada', evento);
  }

  /**
   * Emite `documento:leitores` (m9-09) — o retrato de quem está lendo cada documento — **só** em
   * `campanha:<id>:mestre`. Nunca na sala cheia nem na do espectador: mostraria a leitura de um
   * jogador aos outros. Chamado pela `DocumentoLeituraService` quando o retrato muda.
   */
  emitirDocumentoLeitores(retrato: DocumentoLeitoresDto): void {
    this.servidor.to(salaCampanhaMestre(retrato.campanhaId)).emit('documento:leitores', retrato);
  }

  /**
   * Entrega o retrato atual de presença direto a um socket do mestre que acabou de informar leitura
   * (m9-09) — quem abre a Biblioteca depois dos jogadores já vê quem está lendo. Só a
   * `DocumentoLeituraService` chama, e só para uma conexão de papel `MESTRE`.
   */
  emitirDocumentoLeitoresParaConexao(conexaoId: string, retrato: DocumentoLeitoresDto): void {
    this.servidor.to(conexaoId).emit('documento:leitores', retrato);
  }

  /**
   * Emite `cena:documento-alterado` (m7-25) depois de anexar, remover, reordenar ou apresentar um
   * documento da coluna Documentos — dataless como `campanha:inventario-alterado`: só avisa que a
   * lista mudou, sem `alteracao` nem o item. Vai à sala cheia, à do espectador e à do mestre — quem
   * recebe refaz o `GET` já no próprio recorte (o mestre vê tudo; jogador/espectador, só o
   * revelado). "Focar" no palco do mestre não passa por aqui (não emite, ver `CenaDocumentoService`).
   */
  emitirCenaDocumentoAlterado(evento: CenaDocumentoAlteradoDto): void {
    this.servidor
      .to([
        salaCampanha(evento.campanhaId),
        salaCampanhaEspectador(evento.campanhaId),
        salaCampanhaMestre(evento.campanhaId),
      ])
      .emit('cena:documento-alterado', evento);
  }

  /**
   * Emite um evento do quadro de investigação para a audiência que a `QuadroPropagacaoService`
   * decidiu — o gateway só traduz a audiência em salas. O quadro do mestre vai só para
   * `campanha:<id>:mestre`; o item "Só eu vejo", para o mestre e para a sala do autor.
   */
  emitirQuadro(
    nome: QuadroEventoNomeInternoDto,
    evento:
      | QuadroLugarEventoDto
      | QuadroItemEventoDto
      | QuadroFioEventoDto
      | QuadroZonaEventoDto
      | QuadroCategoriaEventoDto
      | QuadroRemocaoEventoDto,
    audiencia: QuadroAudienciaInternoDto,
  ): void {
    const mestre = salaCampanhaMestre(evento.campanhaId);
    const mesa = [
      salaCampanha(evento.campanhaId),
      salaCampanhaEspectador(evento.campanhaId),
    ];
    switch (audiencia.alvo) {
      case 'MESTRE':
        this.servidor.to(mestre).emit(nome, evento);
        return;
      case 'JOGADORES':
        this.servidor.to(mesa).emit(nome, evento);
        return;
      case 'PRIVADO':
        this.servidor
          .to([mestre, salaCampanhaUsuario(evento.campanhaId, audiencia.usuarioAutorId)])
          .emit(nome, evento);
        return;
      case 'JOGADORES_EXCETO_AUTOR':
        this.servidor
          .to(mesa)
          .except([mestre, salaCampanhaUsuario(evento.campanhaId, audiencia.usuarioAutorId)])
          .emit(nome, evento);
        return;
      case 'USUARIO':
        this.servidor
          .to(salaCampanhaUsuario(evento.campanhaId, audiencia.usuarioId))
          .emit(nome, evento);
        return;
    }
  }

  /**
   * Emite `encontro:iniciativa-pedido` na sala `campanha:<id>` (m7-04) — o mestre chamando os
   * jogadores a rolar a própria iniciativa. É só o **chamado**: a rolagem em si entra pelo fluxo
   * REST de rolagem, como qualquer outra (§9, broadcast-only).
   */
  emitirEncontroIniciativaPedido(
    evento: EncontroIniciativaPedidoDto & { campanhaId: number },
  ): void {
    this.servidor
      .to(salaCampanha(evento.campanhaId))
      .emit('encontro:iniciativa-pedido', evento);
  }

  /**
   * Valida o JWT do handshake com o mesmo mecanismo do Passport (o `JwtService` usa o `JWT_SECRETO`
   * que a `JwtStrategy` verifica). Devolve o payload quando válido, `null` caso contrário.
   */
  private autenticarHandshake(cliente: Socket): JwtPayload | null {
    const token = this.extrairToken(cliente);
    if (!token) {
      return null;
    }
    try {
      return this.jwtService.verify<JwtPayload>(token);
    } catch {
      return null;
    }
  }

  /** Extrai o token do `auth.token` do handshake ou, como alternativa, do header `Authorization`. */
  private extrairToken(cliente: Socket): string | null {
    const autenticacaoHandshake = cliente.handshake.auth as { token?: unknown };
    if (typeof autenticacaoHandshake.token === 'string' && autenticacaoHandshake.token.length > 0) {
      return autenticacaoHandshake.token;
    }

    const cabecalhoAutorizacao = cliente.handshake.headers.authorization;
    if (typeof cabecalhoAutorizacao === 'string' && cabecalhoAutorizacao.startsWith('Bearer ')) {
      return cabecalhoAutorizacao.slice('Bearer '.length);
    }

    return null;
  }

  private definirUsuario(cliente: Socket, usuario: JwtPayload): void {
    (cliente.data as { usuario?: JwtPayload }).usuario = usuario;
  }

  /** A sala da 4.1.4 e as duas da 5.0.0 (m13-06): uma ficha usa só as da versão dela. */
  private salasDaFicha(fichaId: number): string[] {
    return [salaFicha(fichaId), salaFichaAgente(fichaId), salaFichaAgenteLeitura(fichaId)];
  }
}
