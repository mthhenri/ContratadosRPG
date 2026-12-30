import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { IMAGEM_EXTENSAO_POR_MIME } from '@contratados-rpg/shared/validators';
import type {
  EncontroCombatenteAdicionarDto,
  EncontroCombatenteDadosAlterarDto,
  EncontroCombatenteIdentidadeAlterarDto,
  EncontroCombatenteImagemAlterarDto,
  EncontroCombatenteImagemExcluirDto,
  EncontroCombatenteCondicaoAtribuirDto,
  EncontroCombatenteCondicaoRemoverDto,
  EncontroCombatenteEnergiaAjustarDto,
  EncontroCombatenteVidaAjustarDto,
  EncontroCombatenteIniciativaAtribuirDto,
  EncontroCombatenteIniciativaFormulaAlterarDto,
  EncontroCombatenteLinhaDto,
  EncontroEmpateOrdenarDto,
  EncontroEncerrarDto,
  EncontroIniciarDto,
  EncontroIniciativaPedidoDto,
  EncontroIniciativaRolarDto,
  EncontroLinhaDto,
  EncontroRecuperadoDto,
  EncontroRecuperarDto,
  EncontroResumoDto,
  EncontroTurnoAvancarDto,
  EncontroTurnoVoltarDto,
  OrdemTurnoDto,
} from '@contratados-rpg/shared/dtos/encontro';
import type { FichaCriaturaDadosDto } from '@contratados-rpg/shared/dtos/ficha';
import {
  CadenciaEnum,
  CenaStatusEnum,
  EncontroEventoTipoEnum,
  EncontroStatusEnum,
  TipoCampanhaMembroPapelEnum,
  TipoFichaEnum,
} from '@contratados-rpg/shared/enums';
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from '../../core/exceptions';
import { obterMotorDoRegistro, validarMotorDaFicha } from '../../core/motor';
import {
  ARMAZENAMENTO_PROVEDOR,
  ArmazenamentoPastaEnum,
  type ArmazenamentoProvedor,
} from '../../core/armazenamento';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import type { JwtPayload } from '../../core/sessao/jwt-payload.interface';
import { CampanhaRepository } from '../campanha/campanha.repository';
import { FichaService } from '../ficha/ficha.service';
import { recorteCenasDoPapel, validarCenaVisivelAoPapel } from '../campanha/cena-visibilidade';
import { EncontroRepository } from './encontro.repository';
import { montarCombatenteResumo } from './encontro-combatente.mapper';
import { calcularOrdemRodada, ehDaV5 } from './encontro-ordem';
import { ocultarNaoRevelados } from './encontro-revelacao';
import { EncontroV5Service } from './encontro-v5.service';

/**
 * O estado completo do encontro mais o que o recorte por usuário precisa saber para redigi-lo:
 * as fichas de identidade visível (m7-16) e o status da cena-mãe (trava anti-vazamento, m7-22).
 */
interface MontagemEncontro {
  readonly estado: EncontroRecuperadoDto;
  readonly fichaIdsIdentidadeVisivel: ReadonlySet<number>;
  readonly cenaStatus: CenaStatusEnum;
}

/**
 * Regras do módulo `encontro` (m7-03) — a **montagem** do Encontro de Combate: reunir combatentes
 * e coletar as iniciativas. A condução (turnos, vida, condições, log) é a `m7-04`. Criar e
 * encerrar o encontro são da `CenaService` desde a m7-22: o encontro é a estrutura de iniciativa
 * de uma cena, e o ciclo de vida é o da cena-mãe.
 *
 * **Permissões (§14).** Conduzir e montar é privilégio do **mestre** da campanha; **ler** é de
 * qualquer membro. O papel vem de `CampanhaRepository.recuperarMembro` — a mesma fonte usada pelo
 * feed de rolagens —, nunca reimplementado aqui (proibição #28).
 *
 * **Fonte única.** Vida/energia/condições de combatente com ficha são as da ficha: este módulo lê
 * a ficha para montar o resumo e delega qualquer escrita à `FichaService`. Só o avulso tem estado
 * próprio no encontro.
 *
 * **Motor único.** A ordem da rodada (ordenação + intercalação de Cadência) sai do motor da campanha
 * (`obterMotorDoRegistro`); nada de regra de iniciativa reimplementada no backend.
 */
@Injectable()
export class EncontroService {
  constructor(
    private readonly encontroRepositorio: EncontroRepository,
    private readonly campanhaRepositorio: CampanhaRepository,
    private readonly fichaService: FichaService,
    @Inject(forwardRef(() => CampanhaGateway))
    private readonly campanhaGateway: CampanhaGateway,
    @Inject(ARMAZENAMENTO_PROVEDOR)
    private readonly armazenamentoProvedor: ArmazenamentoProvedor,
    private readonly encontroV5: EncontroV5Service,
  ) {}

  // A criação do encontro saiu daqui na m7-22: o encontro só nasce dentro de uma cena, pela
  // `CenaService`, na mesma transação da cena (a invariante "uma ativa por campanha" é dela).

  /**
   * Recupera o estado completo do encontro. Exige ser **membro** da campanha e poder ler a
   * cena-mãe (`cena-visibilidade.ts`): planejada só o mestre; encerrada nunca o jogador — o
   * encontro legado não é um caminho alternativo para o histórico que a própria cena recusa.
   */
  async recuperarEncontro(
    dto: EncontroRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.id);
    const membro = await this.validarMembro(encontroEncontrado.campanhaId, usuarioAtivo);
    // Recusa antes de montar: o log e os combatentes de uma cena vedada nem chegam a ser lidos.
    validarCenaVisivelAoPapel(membro.papel, encontroEncontrado.cenaStatus);
    return this.montarEstadoParaUsuario(await this.montarEstado(encontroEncontrado), usuarioAtivo);
  }

  /**
   * Encontros da campanha. Exige ser **membro**; o recorte é o mesmo da listagem de cenas
   * (`recorteCenasDoPapel`): o mestre vê todos, o jogador só o da cena ativa. Fora o mestre, a
   * contagem de combatentes não inclui o agente oculto de outro dono (o mesmo recorte do estado).
   */
  async listarPorCampanha(
    dto: { campanhaId: number },
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroResumoDto[]> {
    const membro = await this.validarMembro(dto.campanhaId, usuarioAtivo);
    const recorte = recorteCenasDoPapel(membro.papel);
    return this.encontroRepositorio.listarPorCampanha({
      campanhaId: dto.campanhaId,
      incluirCenaPlanejada: recorte.incluirPlanejadas,
      incluirCenaEncerrada: recorte.incluirEncerradas,
      usuarioId: usuarioAtivo.sub,
      omitirAgentesOcultosDeTerceiro: membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE,
    });
  }

  /**
   * Adiciona um combatente — ficha da campanha ou avulso digitado na hora. Só o mestre, e só
   * enquanto o encontro não estiver encerrado.
   *
   * Ficha: precisa existir e pertencer à **mesma campanha** do encontro; a Cadência vem da própria
   * ficha quando é criatura (`FichaCriaturaDadosDto.cadencia`) e é `SINGULAR` para agente/NPC —
   * Cadência é conceito de criatura. Avulso: exige nome e vida máxima.
   */
  async adicionarCombatente(
    dto: EncontroCombatenteAdicionarDto & { encontroId: number },
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.encontroId);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontroEncontrado);

    const maiorOrdem = await this.encontroRepositorio.recuperarMaiorOrdem({
      encontroId: dto.encontroId,
    });

    if (dto.fichaId !== null) {
      const fichaEncontrada = await this.fichaService.recuperarFicha({ id: dto.fichaId }, usuarioAtivo);
      if (fichaEncontrada.campanhaId !== encontroEncontrado.campanhaId) {
        throw new BusinessException('A ficha não pertence à campanha deste encontro');
      }
      const cadencia = this.resolverCadenciaDaFicha(fichaEncontrada.dados);
      await this.encontroRepositorio.adicionarCombatente({
        encontroId: dto.encontroId,
        fichaId: dto.fichaId,
        nomeAvulso: null,
        vidaMaximaAvulso: null,
        vidaAtualAvulso: null,
        cadencia,
        turnosPorRodada: this.resolverTurnosPorRodada(cadencia, fichaEncontrada.dados),
        ordem: maiorOrdem + 1,
        corAvulso: null,
      });
    } else {
      if (
        !dto.nomeAvulso ||
        dto.vidaMaximaAvulso === null ||
        dto.vidaMaximaAvulso <= 0 ||
        !dto.corAvulso
      ) {
        throw new BusinessException('Combatente avulso exige nome, vida máxima e cor');
      }
      this.validarCorAvulso(dto.corAvulso);
      // Na 5.0.0, só a criatura (M17) age mais de uma vez na rodada.
      const cadencia = ehDaV5(encontroEncontrado)
        ? CadenciaEnum.SINGULAR
        : (dto.cadencia ?? CadenciaEnum.SINGULAR);
      await this.encontroRepositorio.adicionarCombatente({
        encontroId: dto.encontroId,
        fichaId: null,
        nomeAvulso: dto.nomeAvulso,
        vidaMaximaAvulso: dto.vidaMaximaAvulso,
        vidaAtualAvulso: dto.vidaMaximaAvulso,
        cadencia,
        turnosPorRodada: this.resolverTurnosPorRodada(cadencia, dto.turnosPorRodada),
        ordem: maiorOrdem + 1,
        corAvulso: dto.corAvulso,
        ...(ehDaV5(encontroEncontrado)
          ? { dadosAvulso: this.encontroV5.conferirDados(dto.dadosAvulso) }
          : {}),
      });
    }

    return this.emitirEstado(encontroEncontrado, usuarioAtivo);
  }

  /** Remove um combatente do encontro (soft delete). Só o mestre, e não em encontro encerrado. */
  async removerCombatente(
    dto: { id: number },
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const combatenteEncontrado = await this.recuperarCombatenteObrigatorio(dto.id);
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(combatenteEncontrado.encontroId);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontroEncontrado);

    if (combatenteEncontrado.imagemUrlAvulso) {
      await this.armazenamentoProvedor.excluirImagem({ caminho: combatenteEncontrado.imagemUrlAvulso });
    }
    const remover = () => this.encontroRepositorio.removerCombatente({ id: dto.id });
    return this.emitirEstado(
      await this.mudarOrdem(encontroEncontrado, remover, usuarioAtivo),
      usuarioAtivo,
    );
  }

  /** Troca Destreza, Sentidos e Nível de Ameaça de um avulso da 5.0.0 (m15-05). Só o mestre. */
  async alterarDadosAvulso(
    dto: EncontroCombatenteDadosAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { encontro } = await this.recuperarContextoMutavel(dto.id, usuarioAtivo);
    this.validarSoDaV5(encontro);
    await this.encontroV5.recuperarAvulso(dto.id);
    const dados = this.encontroV5.conferirDados(dto.dados);
    const alterar = () => this.encontroRepositorio.alterarDadosAvulso({ id: dto.id, dados });
    return this.emitirEstado(
      await this.mudarOrdem(encontro, alterar, usuarioAtivo),
      usuarioAtivo,
    );
  }

  /** Quem age antes entre os empatados da 5.0.0, em que a mesa decide (m15-05). Só o mestre. */
  async ordenarEmpate(
    dto: EncontroEmpateOrdenarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.encontroId);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontroEncontrado);
    this.validarSoDaV5(encontroEncontrado);
    return this.emitirEstado(await this.encontroV5.ordenarEmpate(dto, usuarioAtivo), usuarioAtivo);
  }

  /** Troca a cor de identidade de um avulso, preservando a imagem atual. */
  async alterarIdentidadeAvulso(
    dto: EncontroCombatenteIdentidadeAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    this.validarCorAvulso(dto.cor);
    const { combatente, encontro } = await this.recuperarAvulsoMutavel(dto.id, usuarioAtivo);
    await this.encontroRepositorio.alterarIdentidadeAvulso({
      id: dto.id,
      corAvulso: dto.cor,
      imagemUrlAvulso: combatente.imagemUrlAvulso,
    });
    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /** Envia ou substitui a imagem opcional de um avulso. */
  async alterarImagemAvulso(
    dto: EncontroCombatenteImagemAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { combatente, encontro } = await this.recuperarAvulsoMutavel(dto.id, usuarioAtivo);
    if (dto.arquivo.tamanho === 0) {
      throw new BusinessException('Envie um arquivo de imagem');
    }
    const extensao = IMAGEM_EXTENSAO_POR_MIME[dto.arquivo.mimetype];
    if (!extensao) {
      throw new BusinessException('Formato de imagem inválido: use JPEG, PNG ou WEBP');
    }
    if (dto.arquivo.tamanho > 2 * 1024 * 1024) {
      throw new BusinessException('Imagem maior que o limite permitido (2MB)');
    }
    const imagemSalva = await this.armazenamentoProvedor.salvarImagem({
      pasta: ArmazenamentoPastaEnum.AGENTES,
      conteudo: dto.arquivo.conteudo,
      mimetype: dto.arquivo.mimetype,
      extensao,
    });
    if (combatente.imagemUrlAvulso) {
      await this.armazenamentoProvedor.excluirImagem({ caminho: combatente.imagemUrlAvulso });
    }
    await this.encontroRepositorio.alterarIdentidadeAvulso({
      id: dto.id,
      corAvulso: combatente.corAvulso!,
      imagemUrlAvulso: imagemSalva.caminho,
    });
    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /** Remove a imagem do avulso sem alterar sua cor. */
  async excluirImagemAvulso(
    dto: EncontroCombatenteImagemExcluirDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { combatente, encontro } = await this.recuperarAvulsoMutavel(dto.id, usuarioAtivo);
    if (combatente.imagemUrlAvulso) {
      await this.armazenamentoProvedor.excluirImagem({ caminho: combatente.imagemUrlAvulso });
    }
    await this.encontroRepositorio.alterarIdentidadeAvulso({
      id: dto.id,
      corAvulso: combatente.corAvulso!,
      imagemUrlAvulso: null,
    });
    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /**
   * Atribui a iniciativa de um combatente — o resultado da rolagem do **jogador** ou o override
   * manual do **mestre**. O valor chega somado (rolagem + bônus): o cálculo é do motor de
   * rolagem/ficha.
   *
   * O jogador só atribui a iniciativa do **próprio** combatente (a ficha tem de ser dele); o
   * mestre atribui a de qualquer um.
   */
  async atribuirIniciativa(
    dto: EncontroCombatenteIniciativaAtribuirDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const combatenteEncontrado = await this.recuperarCombatenteObrigatorio(dto.id);
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(combatenteEncontrado.encontroId);
    this.validarEncontroMutavel(encontroEncontrado);

    const membro = await this.validarMembro(encontroEncontrado.campanhaId, usuarioAtivo);
    if (membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      validarCenaVisivelAoPapel(membro.papel, encontroEncontrado.cenaStatus);
      await this.validarCombatenteDoJogador(combatenteEncontrado, usuarioAtivo);
    }

    const alterar = async () => {
      await this.encontroRepositorio.alterarIniciativa({ id: dto.id, iniciativa: dto.iniciativa });
    };
    return this.emitirEstado(
      await this.mudarOrdem(encontroEncontrado, alterar, usuarioAtivo),
      usuarioAtivo,
    );
  }

  /**
   * Sobrescreve (ou remove) a expressão de dados usada para rolar a Iniciativa de um combatente
   * **neste encontro** (m7-19) — mestre-only, cobre casos que a fórmula padrão do sistema não prevê
   * (efeito temporário de cena, condição homebrew, ajuste pontual) sem precisar de sequela ou
   * Formação permanente na ficha. `formula: null` remove a customização e volta ao cálculo padrão.
   * Validada contra a mesma gramática do motor da campanha que os presets de rolagem da ficha
   * já usam — não duplicada aqui.
   */
  async alterarFormulaIniciativa(
    dto: EncontroCombatenteIniciativaFormulaAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const combatenteEncontrado = await this.recuperarCombatenteObrigatorio(dto.id);
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(combatenteEncontrado.encontroId);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontroEncontrado);

    const formula = dto.formula?.trim() || null;
    const { combate } = obterMotorDoRegistro(encontroEncontrado);
    if (formula !== null && !combate.validarFormula(formula)) {
      throw new BusinessException('Expressão de Iniciativa inválida');
    }

    await this.encontroRepositorio.alterarFormulaIniciativa({ id: dto.id, formula });
    return this.emitirEstado(encontroEncontrado, usuarioAtivo);
  }

  /**
   * `Rolar tudo` (mockup): preenche a iniciativa de **quem ainda não tem**, sem sobrescrever o que
   * um jogador já rolou. O valor de cada um chega pronto no mapa `iniciativaPorCombatente` —
   * quem rola é o cliente, com o motor de rolagem; aqui só se persiste o que falta.
   */
  async rolarIniciativasFaltantes(
    dto: EncontroIniciativaRolarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.encontroId);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontroEncontrado);

    const combatentes = await this.encontroRepositorio.listarCombatentes({
      encontroId: dto.encontroId,
    });
    const preencher = async () => {
      for (const combatente of combatentes) {
        const iniciativaSorteada = dto.iniciativaPorCombatente[combatente.id];
        if (combatente.iniciativa === null && iniciativaSorteada !== undefined) {
          await this.encontroRepositorio.alterarIniciativa({
            id: combatente.id,
            iniciativa: iniciativaSorteada,
          });
        }
      }
    };

    return this.emitirEstado(
      await this.mudarOrdem(encontroEncontrado, preencher, usuarioAtivo),
      usuarioAtivo,
    );
  }

  // ── Condução (m7-04) ───────────────────────────────────────────────────────

  /**
   * Inicia o combate (`MONTAGEM` → `ATIVO`). Exige **todos** os combatentes com iniciativa — sem
   * isso não há ordem. Posiciona na rodada 1, primeiro slot, e abre o log.
   */
  async iniciarEncontro(
    dto: EncontroIniciarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.id);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);

    if (encontroEncontrado.status !== EncontroStatusEnum.MONTAGEM) {
      throw new BusinessException('Só um encontro em montagem pode ser iniciado');
    }
    if (encontroEncontrado.cenaStatus === CenaStatusEnum.PLANEJADA) {
      // Pré-montar é o preparo; rodar o combate é coisa da mesa — encontro ATIVO só em cena ATIVA.
      throw new BusinessException('Abra a cena antes de iniciar o combate');
    }

    const combatentes = await this.encontroRepositorio.listarCombatentes({
      encontroId: encontroEncontrado.id,
    });
    if (combatentes.length === 0) {
      throw new BusinessException('O encontro precisa de ao menos um combatente');
    }
    if (combatentes.some((combatente) => combatente.iniciativa === null)) {
      throw new BusinessException('Todos os combatentes precisam de iniciativa para começar');
    }
    if (ehDaV5(encontroEncontrado)) {
      return this.emitirEstado(
        await this.encontroV5.iniciar(encontroEncontrado, usuarioAtivo),
        usuarioAtivo,
      );
    }

    const encontroIniciado = await this.encontroRepositorio.alterarStatus({
      id: encontroEncontrado.id,
      status: EncontroStatusEnum.ATIVO,
      rodadaAtual: 1,
      turnoIndice: 0,
    });
    await this.encontroRepositorio.registrarEvento({
      encontroId: encontroIniciado.id,
      combatenteId: null,
      tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
      rodada: 1,
      turno: 1,
      texto: 'Rodada 1 iniciada',
    });

    return this.emitirEstado(await this.pularTurnosPerdidos(encontroIniciado), usuarioAtivo);
  }

  /**
   * Avança um turno. Ao passar do último slot da rodada, a rodada **incrementa**: as condições
   * expiram (`expirarCondicoes`), cada expiração vira log e a ordem é recalculada a partir do
   * estado corrente — é aí que entradas, saídas e ajustes de iniciativa passam a valer.
   */
  async avancarTurno(
    dto: EncontroTurnoAvancarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.id);
    if (ehDaV5(encontroEncontrado)) {
      // Antes de segurar o combate no banco: quem não é da mesa não o alcança.
      await this.validarMembro(encontroEncontrado.campanhaId, usuarioAtivo);
      const encontroAvancado = await this.encontroV5.avancar(
        dto,
        (encontro, ordem) => this.validarAvancoDeTurno(encontro, ordem, usuarioAtivo),
        usuarioAtivo,
      );
      return this.emitirEstado(encontroAvancado, usuarioAtivo);
    }
    if (encontroEncontrado.status !== EncontroStatusEnum.ATIVO) {
      throw new BusinessException('O combate não está em andamento');
    }
    const ordemRodada = await this.calcularOrdemRodada(encontroEncontrado);
    await this.validarAvancoDeTurno(encontroEncontrado, ordemRodada, usuarioAtivo);
    const proximoIndice = encontroEncontrado.turnoIndice + 1;

    if (proximoIndice < ordemRodada.length) {
      const encontroAvancado = await this.encontroRepositorio.alterarTurno({
        id: encontroEncontrado.id,
        rodadaAtual: encontroEncontrado.rodadaAtual,
        turnoIndice: proximoIndice,
      });
      return this.emitirEstado(await this.pularTurnosPerdidos(encontroAvancado), usuarioAtivo);
    }

    return this.emitirEstado(await this.virarRodada(encontroEncontrado), usuarioAtivo);
  }

  /**
   * Volta um turno — simétrico ao avanço, mas **não ressuscita** condições já expiradas: a
   * expiração é um fato registrado no log, e desfazê-la silenciosamente faria o estado divergir da
   * trilha que a mesa leu. Nunca retrocede além do primeiro turno da rodada 1.
   */
  async voltarTurno(
    dto: EncontroTurnoVoltarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroAtivo(dto.id, usuarioAtivo);
    if (ehDaV5(encontroEncontrado)) {
      return this.emitirEstado(await this.encontroV5.voltar(dto.id, usuarioAtivo), usuarioAtivo);
    }

    if (encontroEncontrado.turnoIndice > 0) {
      const encontroVoltado = await this.encontroRepositorio.alterarTurno({
        id: encontroEncontrado.id,
        rodadaAtual: encontroEncontrado.rodadaAtual,
        turnoIndice: encontroEncontrado.turnoIndice - 1,
      });
      return this.emitirEstado(encontroVoltado, usuarioAtivo);
    }

    if (encontroEncontrado.rodadaAtual <= 1) {
      throw new BusinessException('O combate já está no primeiro turno da primeira rodada');
    }

    const ordemRodada = await this.calcularOrdemRodada(encontroEncontrado);
    const encontroVoltado = await this.encontroRepositorio.alterarTurno({
      id: encontroEncontrado.id,
      rodadaAtual: encontroEncontrado.rodadaAtual - 1,
      turnoIndice: Math.max(ordemRodada.length - 1, 0),
    });
    return this.emitirEstado(encontroVoltado, usuarioAtivo);
  }

  /**
   * Encerra o combate (`MONTAGEM`/`ATIVO` → `ENCERRADO`). Vira histórico imutável; as fichas ficam
   * com a vida em que pararam — o encontro nunca "desfaz" o que aconteceu na mesa.
   *
   * Desde a m7-22 só a `CenaService` chama isto, ao encerrar a cena-mãe (nunca existe cena
   * `ENCERRADA` com encontro aberto, nem o inverso): ela já validou o mestre e abriu a transação, e
   * transmite o estado com {@link emitirEncontroAlterado} **depois** de confirmar — por isso aqui
   * não há validação de papel nem emissão. Encontro já encerrado é no-op.
   */
  async encerrarEncontroDaCena(dto: EncontroEncerrarDto, usuarioAtivo: JwtPayload): Promise<void> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.id);
    if (encontroEncontrado.status === EncontroStatusEnum.ENCERRADO) {
      return;
    }
    await this.encontroRepositorio.alterarStatus({
      id: encontroEncontrado.id,
      status: EncontroStatusEnum.ENCERRADO,
      rodadaAtual: encontroEncontrado.rodadaAtual,
      turnoIndice: encontroEncontrado.turnoIndice,
    });
    if (ehDaV5(encontroEncontrado)) {
      await this.encontroV5.encerrar(encontroEncontrado, usuarioAtivo);
    }
  }

  /**
   * Transmite o estado corrente do encontro na sala da campanha, um recorte por usuário — o
   * mesmo `encontro:alterado` de toda mutação deste service. Usado pela `CenaService` depois de
   * confirmar uma troca de status da cena-mãe (abrir torna o encontro visível aos jogadores;
   * encerrar o fecha para todos).
   */
  async emitirEncontroAlterado(dto: EncontroRecuperarDto): Promise<void> {
    const montagem = await this.montarEstado(await this.recuperarEncontroObrigatorio(dto.id));
    await this.campanhaGateway.emitirEncontroAlterado(montagem.estado.campanhaId, (usuarioDoSocket) =>
      this.montarEstadoParaUsuario(montagem, usuarioDoSocket),
    );
  }

  /**
   * Aplica dano (delta negativo) ou cura (positivo) à Vida de um combatente.
   *
   * **Fonte única:** quem tem ficha muda **na ficha**, pela `FichaService` — agente por
   * `alterarVitalidade`, criatura por `alterarVitalidadeCriatura` (o documento de criatura guarda
   * `vidaAtual` no topo, não em `estado`). Só o avulso muda no próprio encontro. A vida resultante
   * nunca é recalculada aqui: soma-se o delta ao valor corrente lido da fonte.
   */
  async ajustarVida(
    dto: EncontroCombatenteVidaAjustarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { encontro, combatente } = await this.recuperarContextoMutavel(dto.id, usuarioAtivo);
    const segurouTudo = dto.delta === 0 && ehDaV5(encontro) && dto.condicaoDoDano !== undefined;
    if (dto.delta === 0 && !segurouTudo) {
      throw new BusinessException('O ajuste de Vida precisa ser diferente de zero');
    }
    this.validarMotorDoCombatente(combatente);

    const resumo = montarCombatenteResumo(combatente);
    const vidaResultante = resumo.vidaAtual + dto.delta;

    if (ehDaV5(encontro)) {
      await this.encontroV5.ajustarVida(dto, encontro);
    } else if (combatente.fichaId === null) {
      await this.encontroRepositorio.alterarVidaAvulso({
        id: combatente.id,
        vidaAtualAvulso: vidaResultante,
      });
    } else if (combatente.tipoFicha === TipoFichaEnum.CRIATURA) {
      await this.fichaService.alterarVitalidadeCriatura(
        { id: combatente.fichaId, vidaAtual: vidaResultante },
        usuarioAtivo,
      );
    } else if (combatente.tipoFicha === TipoFichaEnum.NPC) {
      await this.fichaService.alterarVitalidadeNpc(
        { id: combatente.fichaId, vidaAtual: vidaResultante },
        usuarioAtivo,
      );
    } else {
      await this.fichaService.alterarVitalidade(
        { id: combatente.fichaId, estado: { vidaAtual: vidaResultante } },
        usuarioAtivo,
      );
    }

    await this.registrarEventoDoTurno(encontro, {
      combatenteId: combatente.id,
      tipo: dto.delta > 0 ? EncontroEventoTipoEnum.CURA : EncontroEventoTipoEnum.DANO,
      texto: segurouTudo
        ? `${resumo.nome} segurou o dano${this.sufixoOrigem(dto.origemTexto)}`
        : dto.delta < 0
          ? `${resumo.nome} sofreu ${Math.abs(dto.delta)} de dano${this.sufixoOrigem(dto.origemTexto)}`
          : `${resumo.nome} recuperou ${dto.delta} de Vida${this.sufixoOrigem(dto.origemTexto)}`,
    });

    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /**
   * Ajusta a Energia de um combatente. Só agente e NPC têm Energia — criatura e avulso não, e o
   * ajuste é recusado em vez de inventar um campo que a regra não prevê.
   */
  async ajustarEnergia(
    dto: EncontroCombatenteEnergiaAjustarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { encontro, combatente } = await this.recuperarContextoMutavel(dto.id, usuarioAtivo);
    this.validarMotorDoCombatente(combatente);
    const resumo = montarCombatenteResumo(combatente);

    if (combatente.fichaId === null || resumo.energiaAtual === null) {
      throw new BusinessException('Este combatente não tem Energia');
    }
    if (dto.delta === 0) {
      throw new BusinessException('O ajuste de Energia precisa ser diferente de zero');
    }

    const energiaAtual = resumo.energiaAtual + dto.delta;
    if (combatente.tipoFicha === TipoFichaEnum.NPC) {
      await this.fichaService.alterarVitalidadeNpc(
        { id: combatente.fichaId, energiaAtual }, usuarioAtivo,
      );
    } else {
      await this.fichaService.alterarVitalidade(
        { id: combatente.fichaId, estado: { energiaAtual } }, usuarioAtivo,
      );
    }

    await this.registrarEventoDoTurno(encontro, {
      combatenteId: combatente.id,
      tipo: EncontroEventoTipoEnum.ENERGIA,
      texto:
        dto.delta < 0
          ? `${resumo.nome} gastou ${Math.abs(dto.delta)} de Energia${this.sufixoOrigem(dto.origemTexto)}`
          : `${resumo.nome} recuperou ${dto.delta} de Energia${this.sufixoOrigem(dto.origemTexto)}`,
    });

    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /**
   * Aplica um marcador de condição ao combatente (`Sangramento · 2 rodadas`). Reaplicar o mesmo
   * nome **substitui** a duração em vez de duplicar a linha — é o que a mesa espera ao renovar um
   * efeito.
   */
  async aplicarCondicao(
    dto: EncontroCombatenteCondicaoAtribuirDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { encontro, combatente } = await this.recuperarContextoMutavel(dto.id, usuarioAtivo);
    if (ehDaV5(encontro)) {
      const nome = await this.encontroV5.aplicarCondicao(dto);
      await this.registrarEventoDoTurno(encontro, {
        combatenteId: combatente.id,
        tipo: EncontroEventoTipoEnum.CONDICAO_APLICADA,
        texto: `${nome} em ${montarCombatenteResumo(combatente).nome}`,
      });
      return this.emitirEstado(encontro, usuarioAtivo);
    }
    if (!dto.nome.trim()) {
      throw new BusinessException('A condição precisa de um nome');
    }

    const condicoesAtuais = combatente.condicoes ?? [];
    const condicoesResultantes = [
      ...condicoesAtuais.filter((condicao) => condicao.nome !== dto.nome),
      { nome: dto.nome, rodadasRestantes: dto.rodadasRestantes, perdeTurno: dto.perdeTurno },
    ];
    await this.encontroRepositorio.alterarCondicoes({
      id: combatente.id,
      condicoes: condicoesResultantes,
    });

    const resumo = montarCombatenteResumo(combatente);
    await this.registrarEventoDoTurno(encontro, {
      combatenteId: combatente.id,
      tipo: EncontroEventoTipoEnum.CONDICAO_APLICADA,
      texto: `${dto.nome} aplicado em ${resumo.nome}`,
    });

    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /** Remove um marcador de condição antes de ele expirar sozinho. */
  async removerCondicao(
    dto: EncontroCombatenteCondicaoRemoverDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { encontro, combatente } = await this.recuperarContextoMutavel(dto.id, usuarioAtivo);
    if (ehDaV5(encontro)) {
      await this.encontroV5.recuperarAvulso(dto.id);
    }

    const condicoesResultantes = (combatente.condicoes ?? []).filter(
      (condicao) => condicao.nome !== dto.nome,
    );
    await this.encontroRepositorio.alterarCondicoes({
      id: combatente.id,
      condicoes: condicoesResultantes,
    });

    const resumo = montarCombatenteResumo(combatente);
    await this.registrarEventoDoTurno(encontro, {
      combatenteId: combatente.id,
      tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA,
      texto: `${dto.nome} removido de ${resumo.nome}`,
    });

    return this.emitirEstado(encontro, usuarioAtivo);
  }

  /**
   * Chama os jogadores a rolar a própria iniciativa. É só o **chamado** — a rolagem entra pelo
   * fluxo REST de rolagem, como qualquer outra, e volta como `atribuirIniciativa`.
   */
  async pedirIniciativa(
    dto: EncontroIniciativaPedidoDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto.id);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontroEncontrado);
    if (encontroEncontrado.cenaStatus === CenaStatusEnum.PLANEJADA) {
      // O chamado vai para a sala inteira: numa cena planejada ele denunciaria o combate (m7-22).
      throw new BusinessException('Abra a cena antes de pedir a iniciativa aos jogadores');
    }

    this.campanhaGateway.emitirEncontroIniciativaPedido({
      id: encontroEncontrado.id,
      campanhaId: encontroEncontrado.campanhaId,
    });
    return (await this.montarEstado(encontroEncontrado)).estado;
  }

  /**
   * Resincroniza os cartões da Iniciativa depois que uma ficha muda **fora** deste service — a
   * ficha flutuante do próprio Encontro (`FichaEdicaoService`, "Receber dano" m7-17) e qualquer
   * outra tela que edite Vida/Energia/Condições continuam escrevendo pela `FichaService` (fonte
   * única, sem duplicar regra aqui), mas esse caminho só emite `ficha:alterada` — evento que a sala
   * `ficha:<id>` recebe, não a `campanha:<id>` que o painel de Iniciativa escuta.
   *
   * Chamado pelo `CampanhaGateway.emitirFichaAlterada` (que não decide nada sozinho — proibição
   * #25, só encaminha) depois de todo `ficha:alterada`. No-op quando a ficha não pertence a uma
   * campanha ou não é combatente de nenhum encontro ainda aberto (`MONTAGEM`/`ATIVO`) — a maioria
   * das chamadas cai aqui, então a consulta fica restrita a achar os encontros abertos antes de
   * montar qualquer estado. Desde a m7-22 pode haver mais de um aberto (o da cena ativa e os das
   * cenas planejadas); o de cena planejada só chega ao mestre, pela trava de
   * {@link montarEstadoParaUsuario}.
   */
  async sincronizarFichaAlterada(fichaId: number, campanhaId: number | null): Promise<void> {
    if (campanhaId === null) {
      return;
    }
    const encontrosAbertos = await this.encontroRepositorio.listarAbertosPorCampanha({ campanhaId });
    for (const encontroAberto of encontrosAbertos) {
      const combatentes = await this.encontroRepositorio.listarCombatentes({
        encontroId: encontroAberto.id,
      });
      if (!combatentes.some((combatente) => combatente.fichaId === fichaId)) {
        continue;
      }

      const montagem = await this.montarEstado(encontroAberto);
      await this.campanhaGateway.emitirEncontroAlterado(montagem.estado.campanhaId, (usuarioDoSocket) =>
        this.montarEstadoParaUsuario(montagem, usuarioDoSocket),
      );
    }
  }

  // ── Apoio da condução ──────────────────────────────────────────────────────

  /** Recupera o encontro exigindo mestre e situação `ATIVO`. */
  private async recuperarEncontroAtivo(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroLinhaDto> {
    const encontroEncontrado = await this.recuperarEncontroObrigatorio(id);
    await this.validarMestre(encontroEncontrado.campanhaId, usuarioAtivo);
    if (encontroEncontrado.status !== EncontroStatusEnum.ATIVO) {
      throw new BusinessException('O combate não está em andamento');
    }
    return encontroEncontrado;
  }

  /**
   * Recusa mexer na ficha de um combatente pelo site de outra versão das regras (m12-07). A
   * `FichaService` confere de novo ao gravar; aqui é antes, porque o resumo já usa as contas dela.
   */
  private validarMotorDoCombatente(combatente: EncontroCombatenteLinhaDto): void {
    if (combatente.fichaId !== null) {
      validarMotorDaFicha({ motor: combatente.fichaMotor });
    }
  }

  /** Recupera combatente + encontro, exigindo mestre e encontro ainda mutável. */
  private async recuperarContextoMutavel(
    combatenteId: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ encontro: EncontroLinhaDto; combatente: EncontroCombatenteLinhaDto }> {
    const combatente = await this.recuperarCombatenteObrigatorio(combatenteId);
    const encontro = await this.recuperarEncontroObrigatorio(combatente.encontroId);
    await this.validarMestre(encontro.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontro);
    return { encontro, combatente };
  }

  /** A ordem de turnos corrente, calculada pelo motor puro a partir de quem tem iniciativa. */
  private async calcularOrdemRodada(encontro: EncontroLinhaDto): Promise<readonly OrdemTurnoDto[]> {
    const linhas = await this.encontroRepositorio.listarCombatentes({ encontroId: encontro.id });
    return calcularOrdemRodada(encontro, linhas.map((linha) => montarCombatenteResumo(linha)));
  }

  /** Mestre conduz livremente; jogador só pode encerrar o turno da ficha que possui. */
  private async validarAvancoDeTurno(
    encontro: EncontroLinhaDto,
    ordemRodada: readonly OrdemTurnoDto[],
    usuarioAtivo: JwtPayload,
  ): Promise<void> {
    const membro = await this.validarMembro(encontro.campanhaId, usuarioAtivo);
    if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
      return;
    }
    validarCenaVisivelAoPapel(membro.papel, encontro.cenaStatus);

    const turnoAtual = ordemRodada[encontro.turnoIndice];
    if (
      !turnoAtual ||
      !(await this.encontroRepositorio.combatentePertenceAoUsuario({
        id: turnoAtual.combatenteId,
        usuarioId: usuarioAtivo.sub,
      }))
    ) {
      throw new UnauthorizedAccessException();
    }
  }

  /**
   * Vira a rodada: expira as condições de todos os combatentes (cada expiração vira log), abre a
   * rodada seguinte no primeiro slot e registra o início. A ordem é recalculada naturalmente, já
   * que sai sempre do estado corrente.
   */
  private async virarRodada(encontro: EncontroLinhaDto): Promise<EncontroLinhaDto> {
    const { combate } = obterMotorDoRegistro(encontro);
    const rodadaSeguinte = encontro.rodadaAtual + 1;
    const combatentes = await this.encontroRepositorio.listarCombatentes({
      encontroId: encontro.id,
    });

    for (const combatente of combatentes) {
      const resultado = combate.expirarCondicoes(combatente.condicoes ?? []);
      if (resultado.expiradas.length === 0) {
        continue;
      }
      await this.encontroRepositorio.alterarCondicoes({
        id: combatente.id,
        condicoes: resultado.condicoes,
      });
      const nome = montarCombatenteResumo(combatente).nome;
      for (const condicaoExpirada of resultado.expiradas) {
        await this.encontroRepositorio.registrarEvento({
          encontroId: encontro.id,
          combatenteId: combatente.id,
          tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA,
          rodada: rodadaSeguinte,
          turno: 1,
          texto: `${condicaoExpirada.nome} expirou em ${nome}`,
        });
      }
    }

    await this.encontroRepositorio.registrarEvento({
      encontroId: encontro.id,
      combatenteId: null,
      tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
      rodada: rodadaSeguinte,
      turno: 1,
      texto: `Rodada ${rodadaSeguinte} iniciada`,
    });

    const encontroVirado = await this.encontroRepositorio.alterarTurno({
      id: encontro.id,
      rodadaAtual: rodadaSeguinte,
      turnoIndice: 0,
    });
    return this.pularTurnosPerdidos(encontroVirado);
  }

  /**
   * Consome automaticamente os turnos de quem está sob um marcador `perdeTurno` (Inconsciente,
   * Insolação e afins), registrando cada perda no log. O laço é limitado ao tamanho da ordem: se
   * **todos** estiverem impedidos, o turno para onde está em vez de girar para sempre — cabe ao
   * mestre resolver a cena.
   */
  private async pularTurnosPerdidos(encontro: EncontroLinhaDto): Promise<EncontroLinhaDto> {
    const { combate } = obterMotorDoRegistro(encontro);
    const ordemRodada = await this.calcularOrdemRodada(encontro);
    if (ordemRodada.length === 0) {
      return encontro;
    }

    const combatentes = await this.encontroRepositorio.listarCombatentes({
      encontroId: encontro.id,
    });
    const combatentePorId = new Map(combatentes.map((combatente) => [combatente.id, combatente]));

    let encontroCorrente = encontro;
    for (let tentativa = 0; tentativa < ordemRodada.length; tentativa += 1) {
      const slot = ordemRodada[encontroCorrente.turnoIndice];
      const combatenteDaVez = slot ? combatentePorId.get(slot.combatenteId) : undefined;
      if (!combatenteDaVez || !combate.combatentePerdeTurno(combatenteDaVez.condicoes ?? [])) {
        return encontroCorrente;
      }

      await this.encontroRepositorio.registrarEvento({
        encontroId: encontroCorrente.id,
        combatenteId: combatenteDaVez.id,
        tipo: EncontroEventoTipoEnum.ESTADO_ALTERADO,
        rodada: encontroCorrente.rodadaAtual,
        turno: encontroCorrente.turnoIndice + 1,
        texto: `${montarCombatenteResumo(combatenteDaVez).nome} perdeu o turno`,
      });

      const proximoIndice = encontroCorrente.turnoIndice + 1;
      if (proximoIndice >= ordemRodada.length) {
        return encontroCorrente;
      }
      encontroCorrente = await this.encontroRepositorio.alterarTurno({
        id: encontroCorrente.id,
        rodadaAtual: encontroCorrente.rodadaAtual,
        turnoIndice: proximoIndice,
      });
    }

    return encontroCorrente;
  }

  /** Registra uma entrada de log na posição corrente do encontro. */
  private async registrarEventoDoTurno(
    encontro: EncontroLinhaDto,
    evento: { combatenteId: number | null; tipo: EncontroEventoTipoEnum; texto: string },
  ): Promise<void> {
    await this.encontroRepositorio.registrarEvento({
      encontroId: encontro.id,
      combatenteId: evento.combatenteId,
      tipo: evento.tipo,
      rodada: Math.max(encontro.rodadaAtual, 1),
      turno: encontro.turnoIndice + 1,
      texto: evento.texto,
    });
  }

  /** Complemento de origem do log ("de V. Corvalho"), quando o mestre informou de onde veio. */
  private sufixoOrigem(origemTexto: string | null): string {
    return origemTexto?.trim() ? ` de ${origemTexto.trim()}` : '';
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────

  /** Recupera o encontro ou estoura 404. */
  private async recuperarEncontroObrigatorio(id: number): Promise<EncontroLinhaDto> {
    const encontroEncontrado = await this.encontroRepositorio.recuperarPorId({ id });
    if (!encontroEncontrado) {
      throw new ResourceNotFoundException('Encontro');
    }
    return encontroEncontrado;
  }

  /** Recupera o combatente ou estoura 404. */
  private async recuperarCombatenteObrigatorio(id: number): Promise<EncontroCombatenteLinhaDto> {
    const combatenteEncontrado = await this.encontroRepositorio.recuperarCombatentePorId({ id });
    if (!combatenteEncontrado) {
      throw new ResourceNotFoundException('Combatente');
    }
    return combatenteEncontrado;
  }

  /** Recupera e autoriza a edição da identidade de um avulso em encontro mutável. */
  private async recuperarAvulsoMutavel(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ combatente: EncontroCombatenteLinhaDto; encontro: EncontroLinhaDto }> {
    const combatente = await this.recuperarCombatenteObrigatorio(id);
    if (combatente.fichaId !== null || !combatente.corAvulso) {
      throw new BusinessException('A identidade visual só pode ser alterada em combatente avulso');
    }
    const encontro = await this.recuperarEncontroObrigatorio(combatente.encontroId);
    await this.validarMestre(encontro.campanhaId, usuarioAtivo);
    this.validarEncontroMutavel(encontro);
    return { combatente, encontro };
  }

  /** Cor CSS hexadecimal completa usada como identidade visual do avulso. */
  private validarCorAvulso(cor: string): void {
    if (!/^#[0-9a-f]{6}$/i.test(cor)) {
      throw new BusinessException('Cor do avulso inválida');
    }
  }

  /** Exige ser membro da campanha; devolve o papel para quem precisa distinguir mestre. */
  private async validarMembro(
    campanhaId: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ papel: TipoCampanhaMembroPapelEnum }> {
    const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
      campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membroEncontrado) {
      throw new UnauthorizedAccessException();
    }
    return membroEncontrado;
  }

  /** Exige ser o **mestre** da campanha — quem monta e conduz o encontro. */
  private async validarMestre(campanhaId: number, usuarioAtivo: JwtPayload): Promise<void> {
    const membroEncontrado = await this.validarMembro(campanhaId, usuarioAtivo);
    if (membroEncontrado.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
  }

  /**
   * Faz uma mudança que pode mexer na ordem. Na 5.0.0 a vez continua com quem estava agindo (m15-05);
   * na 4.1.4, só a mudança, como sempre foi.
   */
  private async mudarOrdem(
    encontro: EncontroLinhaDto,
    mudar: () => Promise<void>,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroLinhaDto> {
    if (ehDaV5(encontro)) {
      return this.encontroV5.reordenarDepois(encontro, mudar, usuarioAtivo);
    }
    await mudar();
    return encontro;
  }

  private validarSoDaV5(encontro: EncontroLinhaDto): void {
    if (!ehDaV5(encontro)) {
      throw new BusinessException('Isto é só dos combates das regras 5.0.0.');
    }
  }

  /** Encontro encerrado é histórico imutável. */
  private validarEncontroMutavel(encontro: EncontroLinhaDto): void {
    if (encontro.status === EncontroStatusEnum.ENCERRADO) {
      throw new BusinessException('Encontro encerrado não aceita alterações');
    }
  }

  /**
   * Um jogador só mexe na iniciativa do combatente cuja ficha ele **pode ver** — a mesma matriz
   * §14 de `FichaService.recuperarFicha`, reusada em vez de reimplementada. Combatente avulso não
   * tem ficha: só o mestre atribui.
   */
  private async validarCombatenteDoJogador(
    combatente: EncontroCombatenteLinhaDto,
    usuarioAtivo: JwtPayload,
  ): Promise<void> {
    if (combatente.fichaId === null) {
      throw new UnauthorizedAccessException();
    }
    await this.fichaService.recuperarFicha({ id: combatente.fichaId }, usuarioAtivo);
  }

  /**
   * Cadência do combatente com ficha. Só o documento de **criatura** tem `cadencia`
   * (`FichaCriaturaDadosDto`) — agente e NPC são sempre `SINGULAR`, porque Cadência é conceito de
   * criatura (`guia_de_mestre-v4.2.0.md`). Por isso a origem é lida do próprio documento, e não de
   * um `tipoFicha`: `FichaRecuperadaDto` não carrega o tipo, e inventar uma segunda consulta só
   * para descobri-lo seria pior que perguntar ao dado que já está em mãos.
   */
  private resolverCadenciaDaFicha(dados: unknown): CadenciaEnum {
    const cadenciaDoDocumento = (dados as Partial<FichaCriaturaDadosDto>).cadencia;
    const cadenciasValidas = Object.values(CadenciaEnum) as string[];
    if (cadenciaDoDocumento && cadenciasValidas.includes(cadenciaDoDocumento)) {
      return cadenciaDoDocumento;
    }
    return CadenciaEnum.SINGULAR;
  }

  /** Resolve o número efetivo de turnos; Frenética exige valor declarado a partir de 4. */
  private resolverTurnosPorRodada(cadencia: CadenciaEnum, origem: unknown): number {
    if (cadencia !== CadenciaEnum.FRENETICA) {
      return cadencia === CadenciaEnum.SINGULAR ? 1 : cadencia === CadenciaEnum.DUPLA ? 2 : 3;
    }
    const valor =
      typeof origem === 'number'
        ? origem
        : (origem as Partial<FichaCriaturaDadosDto> | null)?.turnosPorRodada;
    if (typeof origem === 'object' && origem !== null && valor === undefined) {
      return 4;
    }
    if (!Number.isInteger(valor) || (valor as number) < 4) {
      throw new BusinessException('Cadência Frenética exige ao menos 4 turnos por rodada');
    }
    return valor as number;
  }

  /**
   * Monta o estado completo: combatentes resolvidos (ficha lida, nunca duplicada), a ordem da
   * rodada calculada pelo **motor puro** e o log. Combatente sem iniciativa fica fora da ordem —
   * ela só faz sentido quando todos rolaram (o início do combate exige isso, `m7-04`).
   *
   * Junto do estado, devolve `fichaIdsIdentidadeVisivel` (m7-16): os agentes cuja ficha **não**
   * está oculta (`ficha.oculta`, já carregado na mesma linha do combatente — proibição #28 é sobre
   * reimplementar a consulta de **permissão** dos números, não sobre reler uma coluna já em mãos).
   * `montarEstadoParaUsuario` usa esse conjunto pra decidir quem mantém a "carteirinha" mesmo sem
   * `usuario_ficha_acesso`. E devolve o status da cena-mãe (m7-22), que a mesma função usa para a
   * trava anti-vazamento.
   */
  private async montarEstado(encontro: EncontroLinhaDto): Promise<MontagemEncontro> {
    const linhasCombatentes = await this.encontroRepositorio.listarCombatentes({
      encontroId: encontro.id,
    });
    const combatentes = linhasCombatentes.map((linha) => montarCombatenteResumo(linha));
    const eventos = await this.encontroRepositorio.listarEventos({ encontroId: encontro.id });
    const ordemRodada = calcularOrdemRodada(encontro, combatentes);

    const fichaIdsIdentidadeVisivel = new Set(
      linhasCombatentes
        .filter((linha) => linha.fichaId !== null && linha.fichaOculta !== true)
        .map((linha) => linha.fichaId as number),
    );

    return {
      estado: {
        id: encontro.id,
        campanhaId: encontro.campanhaId,
        cenaId: encontro.cenaId,
        nome: encontro.nome,
        status: encontro.status,
        rodadaAtual: encontro.rodadaAtual,
        turnoIndice: encontro.turnoIndice,
        combatentes,
        ordemRodada,
        eventos,
      },
      fichaIdsIdentidadeVisivel,
      cenaStatus: encontro.cenaStatus,
    };
  }

  /**
   * Aplica o recorte de revelação (m7-06) do ponto de vista de **um** usuário. O mestre recebe o
   * estado intacto; qualquer outro membro recebe o estado filtrado pelas fichas que ele pode abrir
   * na campanha (números) — e pelas fichas de agente não oculto, pra "carteirinha" (m7-16).
   *
   * O conjunto de fichas com números visíveis vem de `FichaService.listarFichas` — a **service
   * dona** da regra §14, que já distingue mestre de jogador e consulta `usuario_ficha_acesso`.
   * Nada de uma segunda consulta de permissão aqui (proibição #28). `ESPECTADOR` é a única exceção:
   * `listarFichas` sempre o rejeita (decisão de produto #4, m8-espectadores-campanha — espectador
   * nunca vê ficha), então o conjunto sai vazio direto, sem chamar a service — não é uma segunda
   * regra, é o mesmo fato já conhecido, só evitando a exceção.
   *
   * **Trava anti-vazamento (m7-22 + `jogador-acesso-somente-cena-atual`).** Encontro de cena que o
   * papel não lê (`validarCenaVisivelAoPapel`: planejada para quem não é mestre, encerrada para o
   * jogador) recusa (403) — na leitura REST e no broadcast: o gateway descarta o socket cujo recorte
   * estoura, então o `encontro:alterado` de uma cena em preparo só chega ao mestre e o da cena que
   * acabou de encerrar não chega ao jogador (ele refaz a leitura pelo `cena:alterada`).
   */
  private async montarEstadoParaUsuario(
    montagem: MontagemEncontro,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const { estado, fichaIdsIdentidadeVisivel } = montagem;
    const membro = await this.validarMembro(estado.campanhaId, usuarioAtivo);
    if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
      return estado;
    }
    validarCenaVisivelAoPapel(membro.papel, montagem.cenaStatus);
    const fichasVisiveis =
      membro.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR
        ? []
        : await this.fichaService.listarFichas({ campanhaId: estado.campanhaId }, usuarioAtivo);
    return ocultarNaoRevelados(
      estado,
      new Set(fichasVisiveis.map((ficha) => ficha.id)),
      fichaIdsIdentidadeVisivel,
    );
  }

  /**
   * Encontro não-encerrado da campanha redigido para o recorte comum do Painel do espectador
   * (m8-05): `ESPECTADOR` real e `MESTRE` em prévia recebem exatamente o mesmo resultado — nenhuma
   * ficha visível, igual ao ramo `ESPECTADOR` de {@link montarEstadoParaUsuario} acima, mas
   * calculado **sem depender de quem pediu** (o mestre em prévia continua sendo mestre de verdade;
   * usar a identidade real dele te devolveria o encontro sem redação nenhuma). Não valida o
   * requisitante: quem chama (`CampanhaProjecaoService.recuperarPainelEspectador`) já validou
   * mestre-ou-espectador antes de chegar aqui (proibição #28). `null` sem encontro em andamento.
   */
  async recuperarEncontroAtivoParaEspectador(dto: {
    readonly campanhaId: number;
  }): Promise<EncontroRecuperadoDto | null> {
    return this.recuperarEncontroAbertoRedigido(dto.campanhaId, []);
  }

  /**
   * Encontro não-encerrado da campanha redigido com a identidade do **alvo** (m8-05, prévia de
   * jogador — `CampanhaProjecaoService.recuperarPreviaJogador`) — mesma regra de
   * `montarEstadoParaUsuario`, mas a visibilidade de ficha nunca usa `usuarioAtivo`, e sim
   * `FichaService.listarFichasParaAlvo` (que já valida o alvo `JOGADOR` ativo da campanha — não
   * repetido aqui). Não valida o requisitante: quem chama já validou mestre requisitante + alvo
   * (proibição #28). `null` sem encontro em andamento.
   */
  async recuperarEncontroAtivoParaAlvo(dto: {
    readonly campanhaId: number;
    readonly usuarioAlvoId: number;
  }): Promise<EncontroRecuperadoDto | null> {
    const fichasVisiveis = await this.fichaService.listarFichasParaAlvo(dto);
    return this.recuperarEncontroAbertoRedigido(dto.campanhaId, fichasVisiveis);
  }

  /**
   * Base comum das duas leituras acima: acha o encontro não-encerrado da cena **ativa** da campanha
   * (`recuperarAbertoDaCenaAtiva` — encontro de cena planejada nunca chega a espectador nem a
   * prévia de jogador, m7-22) e aplica a revelação (m7-06) com o conjunto de fichas dado.
   */
  private async recuperarEncontroAbertoRedigido(
    campanhaId: number,
    fichasVisiveis: readonly { readonly id: number }[],
  ): Promise<EncontroRecuperadoDto | null> {
    const encontroAberto = await this.encontroRepositorio.recuperarAbertoDaCenaAtiva({ campanhaId });
    if (!encontroAberto) {
      return null;
    }
    const { estado, fichaIdsIdentidadeVisivel } = await this.montarEstado(encontroAberto);
    return ocultarNaoRevelados(
      estado,
      new Set(fichasVisiveis.map((ficha) => ficha.id)),
      fichaIdsIdentidadeVisivel,
    );
  }

  /**
   * Monta o estado e o transmite na sala da campanha (§9, broadcast-only): a emissão acontece
   * **depois** da persistência, e nenhuma escrita entra pelo gateway.
   *
   * **Por que a emissão é por usuário (m7-06).** O payload do encontro carrega Vida e defesas de
   * criatura, e a sala `campanha:<id>` mistura mestre e jogadores — um `emit` único entregaria a
   * todos o que só o mestre pode ver. O precedente do `ficha:alterada` (omitir o campo privado
   * para a sala inteira) não serve aqui: o que é segredo para o jogador é justamente o que o painel
   * do mestre existe para mostrar. Então o gateway percorre os sockets da sala e esta service monta
   * um recorte por **usuário distinto** — uma consulta de fichas visíveis por pessoa conectada, não
   * por socket.
   *
   * O retorno é o recorte de **quem chamou**: um jogador que atribui a própria iniciativa não pode
   * receber pela resposta REST o que o broadcast lhe esconderia.
   */
  private async emitirEstado(
    encontro: EncontroLinhaDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    const montagem = await this.montarEstado(encontro);
    await this.campanhaGateway.emitirEncontroAlterado(montagem.estado.campanhaId, (usuarioDoSocket) =>
      this.montarEstadoParaUsuario(montagem, usuarioDoSocket),
    );
    return this.montarEstadoParaUsuario(montagem, usuarioAtivo);
  }
}
