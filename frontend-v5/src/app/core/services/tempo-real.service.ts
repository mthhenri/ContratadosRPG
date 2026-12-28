import { InjectionToken, Injectable, effect, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';

import type { CalendarioAlteradoDto } from '@contratados-rpg/shared/dtos/calendario';
import type {
  CampanhaAcessoAlteradoDto,
  CampanhaEstadoAlteradaDto,
  CampanhaInventarioAlteradoDto,
  CampanhaMembroEntradaDto,
} from '@contratados-rpg/shared/dtos/campanha';
import type { CenaAlteradaDto, CenaDocumentoAlteradoDto } from '@contratados-rpg/shared/dtos/cena';
import type {
  DocumentoBibliotecaAlteradaDto,
  DocumentoOrganizacaoAlteradaDto,
  DocumentoLeitoresDto,
  DocumentoLeituraInformarDto,
} from '@contratados-rpg/shared/dtos/documento';
import type {
  EncontroAlteradoDto,
  EncontroIniciativaPedidoDto,
} from '@contratados-rpg/shared/dtos/encontro';
import type {
  FichaAcessoRevogadoDto,
  FichaAlteradaDto,
  FichaCampanhaRemovidaDto,
  FichaCampanhaRecortesAlteradosDto,
  FichaResumoDto,
  FichaVisibilidadeAlteradaDto,
} from '@contratados-rpg/shared/dtos/ficha';
import type {
  QuadroCategoriaEventoDto,
  QuadroFioEventoDto,
  QuadroItemEventoDto,
  QuadroLugarEventoDto,
  QuadroPresencaEnviarDto,
  QuadroPresencaPedirDto,
  QuadroPresencaRecebidaDto,
  QuadroRemocaoEventoDto,
  QuadroZonaEventoDto,
} from '@contratados-rpg/shared/dtos/quadro';
import type { RolagemExcluidaDto, RolagemResumoDto, RolagemRecortesAlteradosDto } from '@contratados-rpg/shared/dtos/rolagem';
import type {
  PaginaCadernoEsquadraoAlteradaDto,
  PaginaCadernoEsquadraoPresencaDto,
  PaginaCadernoResumoDto,
} from '@contratados-rpg/shared/dtos/pagina-caderno';

import type { FichaAgenteRevisoesDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { environment } from '../../../environments/environment';
import { SessaoService } from './sessao.service';

/**
 * Fábrica do socket (seam de teste). O padrão é o `io` do `socket.io-client`; nos testes um fake é
 * injetado por este token — evita `vi.mock` do módulo (que contamina entre specs que importam o
 * serviço real).
 */
export const SOCKET_FACTORY = new InjectionToken<typeof io>('SOCKET_FACTORY', {
  providedIn: 'root',
  factory: () => io,
});

/**
 * Cliente Socket.IO do tempo real (m3-08) — consome o gateway **broadcast-only** da m3-05. Mantém
 * **uma** conexão autenticada pelo JWT da sessão (m2-06), entra nas salas `ficha:<id>` /
 * `campanha:<id>` e repassa os eventos de negócio (`ficha:alterada`, `ficha:criada`,
 * `membro:entrou`) aos consumidores. O estado de conexão fica em **Signals**; os eventos, em
 * `Observable`s (cada evento é um instante, não um estado — as telas reagem por evento).
 *
 * **Nunca emite mutação** (proibição #25): só `*:entrar` para ingressar em sala. Toda escrita
 * continua por REST — a service do backend é o árbitro (§14) e emite o broadcast após persistir.
 * Única exceção: `enviarPresencaEsquadrao` — presença Yjs (cursor, seleção) do Caderno do
 * Esquadrão (P-039) é efêmera, nunca persistida nem indexada, então não é a mutação que a
 * proibição veda; o gateway só retransmite o payload à sala, sem decodificá-lo. A presença do quadro
 * de investigação (`enviarPresencaQuadro`, quadro-06) segue a mesma regra.
 *
 * **Ressincronização (§9):** o Render free tier dorme e derruba conexões. A cada **reconexão** o
 * serviço reingressa nas salas conhecidas (o servidor perde as salas ao cair o socket) e sinaliza
 * a reconexão — as telas refazem o fetch da ficha aberta / da lista. A primeira conexão não conta
 * como reconexão (a tela já carregou pelo caminho normal).
 *
 * **`reconexao` vs. `reconexao$` (P-083):** `reconexao` é o contador total desde o boot da sessão
 * — útil só para depuração/teste, nunca para decidir se **este** consumidor deve refazer algo: um
 * consumidor montado depois de uma reconexão já veria `reconexao() > 0` no primeiro `effect()` e
 * refaria a carga de novo, duplicando a carga inicial (achado da revisão de 2026-09-26). `reconexao$`
 * é o mecanismo comum para isso — um evento por reconexão **real**, que só chega a quem já estava
 * assinado quando ela aconteceu (semântica nativa de `Subject`: nunca reproduz o passado para quem
 * assina depois). Todo consumidor que precisa ressincronizar ao reconectar assina `reconexao$`,
 * nunca lê `reconexao()` num `effect()`.
 */
@Injectable({ providedIn: 'root' })
export class TempoRealService {
  private readonly sessaoService = inject(SessaoService);
  private readonly criarSocket = inject(SOCKET_FACTORY);

  private socket: Socket | null = null;
  private jaConectou = false;
  /** Token com que o socket atual foi aberto — reconecta se a sessão trocar (logout+login). */
  private tokenConectado: string | null = null;

  /** Referências ativas de sala — só chaves positivas reingressam após uma reconexão. */
  private readonly referenciasSalasFicha = new Map<number, number>();
  private readonly referenciasSalasCampanha = new Map<number, number>();
  private readonly referenciasSalasFichaAgente = new Map<number, number>();

  private readonly fichaAgenteIngressadaSubject = new Subject<number>();
  private readonly fichaAgenteMudouSubject = new Subject<FichaAgenteRevisoesDto>();
  /**
   * Entrou na sala da ficha 5.0.0, na primeira vez e em toda reconexão (m13-06). É a hora de buscar
   * o que mudou antes de os avisos começarem a chegar.
   */
  readonly fichaAgenteIngressada$ = this.fichaAgenteIngressadaSubject.asObservable();
  /** Uma ficha 5.0.0 aberta mudou: só a revisão nova, com o resumo. */
  readonly fichaAgenteMudou$ = this.fichaAgenteMudouSubject.asObservable();

  /** `true` enquanto o socket está conectado ao gateway. */
  readonly conectado = signal(false);
  /**
   * `true` desde a primeira `conectar()` bem-sucedida (token presente) até `desconectar()` — o
   * app inteiro alguma vez pediu tempo real nesta sessão. O selo global da topbar (ui-21) só
   * mostra "offline" quando `ativo && !conectado`: sem isso, toda página apareceria offline antes
   * de qualquer tela de ficha/campanha jamais ter chamado `conectar()`.
   */
  readonly ativo = signal(false);
  /** Contador que incrementa a cada **reconexão** — só depuração/teste, ver nota de classe acima. */
  readonly reconexao = signal(0);
  private readonly reconexaoSubject = new Subject<void>();
  /** Emite uma vez por **reconexão real** — mecanismo comum de ressincronização (P-083, nota acima). */
  readonly reconexao$: Observable<void> = this.reconexaoSubject.asObservable();
  private readonly campanhaIngressadaSubject = new Subject<number>();
  /** Confirma o ingresso autorizado na sala, inclusive no primeiro connect e após reconexão. */
  readonly campanhaIngressada$: Observable<number> = this.campanhaIngressadaSubject.asObservable();

  private readonly fichaAlteradaSubject = new Subject<FichaAlteradaDto>();
  private readonly fichaCriadaSubject = new Subject<FichaResumoDto>();
  private readonly fichaVisibilidadeAlteradaSubject =
    new Subject<FichaVisibilidadeAlteradaDto>();
  private readonly fichaRecortesAlteradosSubject = new Subject<FichaCampanhaRecortesAlteradosDto>();
  private readonly fichaRemovidaDaCampanhaSubject = new Subject<FichaCampanhaRemovidaDto>();
  private readonly membroEntrouSubject = new Subject<CampanhaMembroEntradaDto>();
  private readonly quadroLugarAlteradoSubject = new Subject<QuadroLugarEventoDto>();
  private readonly quadroItemAlteradoSubject = new Subject<QuadroItemEventoDto>();
  private readonly quadroFioAlteradoSubject = new Subject<QuadroFioEventoDto>();
  private readonly quadroZonaAlteradaSubject = new Subject<QuadroZonaEventoDto>();
  private readonly quadroCategoriaAlteradaSubject = new Subject<QuadroCategoriaEventoDto>();
  private readonly quadroRemovidoSubject = new Subject<QuadroRemocaoEventoDto>();
  /** Quadro de investigação (quadro-02): cada evento traz o objeto, menos a remoção (só ids). */
  readonly quadroLugarAlterado$ = this.quadroLugarAlteradoSubject.asObservable();
  readonly quadroItemAlterado$ = this.quadroItemAlteradoSubject.asObservable();
  readonly quadroFioAlterado$ = this.quadroFioAlteradoSubject.asObservable();
  readonly quadroZonaAlterada$ = this.quadroZonaAlteradaSubject.asObservable();
  readonly quadroCategoriaAlterada$ = this.quadroCategoriaAlteradaSubject.asObservable();
  readonly quadroRemovido$ = this.quadroRemovidoSubject.asObservable();
  private readonly campanhaAcessoAlteradoSubject = new Subject<CampanhaAcessoAlteradoDto>();
  private readonly acessoRevogadoSubject = new Subject<FichaAcessoRevogadoDto>();
  private readonly rolagemRecortesAlteradosSubject = new Subject<RolagemRecortesAlteradosDto>();
  readonly rolagemRecortesAlterados$ = this.rolagemRecortesAlteradosSubject.asObservable();
  private readonly rolagemRegistradaSubject = new Subject<RolagemResumoDto>();
  private readonly rolagemExcluidaSubject = new Subject<RolagemExcluidaDto>();
  private readonly estadoAlteradoSubject = new Subject<CampanhaEstadoAlteradaDto>();
  private readonly inventarioAlteradoSubject = new Subject<CampanhaInventarioAlteradoDto>();
  private readonly encontroAlteradoSubject = new Subject<EncontroAlteradoDto>();
  private readonly cenaAlteradaSubject = new Subject<CenaAlteradaDto>();
  private readonly cenaDocumentoAlteradoSubject = new Subject<CenaDocumentoAlteradoDto>();
  private readonly documentoAlteradoSubject = new Subject<DocumentoBibliotecaAlteradaDto>();
  private readonly documentoOrganizacaoAlteradaSubject =
    new Subject<DocumentoOrganizacaoAlteradaDto>();
  private readonly calendarioAlteradoSubject = new Subject<CalendarioAlteradoDto>();
  private readonly documentoLeitoresSubject = new Subject<DocumentoLeitoresDto>();
  private readonly encontroIniciativaPedidoSubject = new Subject<
    EncontroIniciativaPedidoDto & { campanhaId: number }
  >();
  private readonly paginaEsquadraoCriadaSubject = new Subject<PaginaCadernoResumoDto>();
  private readonly paginaEsquadraoAlteradaSubject = new Subject<PaginaCadernoEsquadraoAlteradaDto>();
  private readonly paginaEsquadraoExcluidaSubject = new Subject<{
    readonly campanhaId: number;
    readonly paginaId: number;
  }>();
  private readonly presencaEsquadraoSubject = new Subject<PaginaCadernoEsquadraoPresencaDto>();

  /** Uma ficha da campanha foi alterada (na sala `ficha:<id>` em que o cliente está). */
  readonly fichaAlterada$: Observable<FichaAlteradaDto> = this.fichaAlteradaSubject.asObservable();
  /** Uma ficha foi criada na campanha (resumo, sem `dados` — §14; na sala `campanha:<id>`). */
  readonly fichaCriada$: Observable<FichaResumoDto> = this.fichaCriadaSubject.asObservable();
  /** A visibilidade de uma ficha mudou; consumidores refazem o recorte autorizado da campanha. */
  readonly fichaVisibilidadeAlterada$: Observable<FichaVisibilidadeAlteradaDto> =
    this.fichaVisibilidadeAlteradaSubject.asObservable();
  /** Recortes autorizados que precisam de releitura após uma mutação de ficha. */
  readonly fichaRecortesAlterados$: Observable<FichaCampanhaRecortesAlteradosDto> =
    this.fichaRecortesAlteradosSubject.asObservable();
  /** Uma ficha saiu da campanha (voltou ao acervo ou foi movida); consumidores refazem o recorte. */
  readonly fichaRemovidaDaCampanha$: Observable<FichaCampanhaRemovidaDto> =
    this.fichaRemovidaDaCampanhaSubject.asObservable();
  /** Um membro entrou na campanha (na sala `campanha:<id>`). */
  readonly membroEntrou$: Observable<CampanhaMembroEntradaDto> =
    this.membroEntrouSubject.asObservable();
  /**
   * O acesso de visualização de alguém a uma ficha foi revogado (m3-51, item 27 — "expulsão"): a
   * tela da ficha, se aberta pelo revogado, se redireciona para fora. Emitido pra sala `ficha:<id>`
   * inteira — quem escuta decide se o `usuarioId` bate com o próprio.
   */
  readonly acessoRevogado$: Observable<FichaAcessoRevogadoDto> =
    this.acessoRevogadoSubject.asObservable();
  /**
   * Uma rolagem `PUBLICA` foi registrada numa ficha da campanha (m3-27; na sala `campanha:<id>`
   * em que o cliente está). Rolagens `PRIVADA` nunca chegam por aqui (o backend só broadcasta
   * públicas) — o autor/mestre as vê pelo REST no próximo carregamento do feed.
   */
  readonly rolagemRegistrada$: Observable<RolagemResumoDto> =
    this.rolagemRegistradaSubject.asObservable();
  /**
   * Uma rolagem foi excluída por um `ADMIN` (I-033) — chega na mesma sala em que
   * `rolagemRegistrada$` chegaria e leva só o `id` (sem conteúdo). Quem lista rolagens a tira da
   * lista. Também é alimentado por `notificarRolagemExcluida` para o próprio admin que excluiu, que
   * pode nem estar na sala.
   */
  readonly rolagemExcluida$: Observable<RolagemExcluidaDto> =
    this.rolagemExcluidaSubject.asObservable();
  readonly estadoAlterado$: Observable<CampanhaEstadoAlteradaDto> =
    this.estadoAlteradoSubject.asObservable();
  readonly inventarioAlterado$: Observable<CampanhaInventarioAlteradoDto> =
    this.inventarioAlteradoSubject.asObservable();
  /**
   * O Encontro de Combate da campanha mudou (m7) — o payload é o **estado completo** já
   * persistido (sala `campanha:<id>`), então a tela substitui o que tem em vez de aplicar
   * um delta. Emitido pela service depois de salvar (§9, broadcast-only).
   */
  readonly encontroAlterado$: Observable<EncontroAlteradoDto> =
    this.encontroAlteradoSubject.asObservable();
  /**
   * Uma cena da campanha mudou (m7-22) — só o resumo (`CenaResumoDto`); o estado do encontro dela
   * segue pelo `encontro:alterado`. Cena `PLANEJADA` só chega ao mestre (sala
   * `campanha:<id>:mestre`, trava anti-vazamento): o jogador nunca recebe o evento de uma cena
   * que não pode ver.
   */
  readonly cenaAlterada$: Observable<CenaAlteradaDto> = this.cenaAlteradaSubject.asObservable();
  /** Só o usuário afetado recebe; clientes refazem seus GETs autorizados. */
  readonly campanhaAcessoAlterado$ = this.campanhaAcessoAlteradoSubject.asObservable();
  /** `cena:documento-alterado` (m7-25) — dataless; quem recebe refaz o `GET` da coluna Documentos. */
  readonly cenaDocumentoAlterado$: Observable<CenaDocumentoAlteradoDto> =
    this.cenaDocumentoAlteradoSubject.asObservable();
  /**
   * A biblioteca de documentos da campanha mudou (m9-02) — só **que** mudou (`alteracao` e o
   * `documentoId`, `null` numa reordenação), sem título nem conteúdo: a tela refaz a listagem por
   * REST, já recortada pelo papel. Documento oculto só chega ao mestre (sala
   * `campanha:<id>:mestre`, trava anti-vazamento).
   */
  readonly documentoAlterado$: Observable<DocumentoBibliotecaAlteradaDto> =
    this.documentoAlteradoSubject.asObservable();
  /**
   * Mudança nas pastas da Biblioteca (`documento:organizacao-alterada`). Dataless: avisa que a
   * organização **do cargo deste usuário** mudou — o servidor só entrega a do mestre ao mestre e a
   * dos jogadores a jogadores e espectadores; quem recebe busca a organização por REST.
   */
  readonly documentoOrganizacaoAlterada$: Observable<DocumentoOrganizacaoAlteradaDto> =
    this.documentoOrganizacaoAlteradaSubject.asObservable();
  /** `calendario:alterado` — invalidador sem dados; a tela refaz o GET do próprio recorte. */
  readonly calendarioAlterado$: Observable<CalendarioAlteradoDto> =
    this.calendarioAlteradoSubject.asObservable();
  /**
   * Quem está lendo cada documento da Biblioteca (m9-09) — o **retrato completo** da campanha, sem
   * o mestre; só a sala `campanha:<id>:mestre` (ou o próprio socket do mestre, ao informar leitura)
   * recebe. Quem escuta substitui o que tem, sem reconciliar (m9-10).
   */
  readonly documentoLeitores$: Observable<DocumentoLeitoresDto> =
    this.documentoLeitoresSubject.asObservable();
  /**
   * O mestre pediu que os jogadores rolem a própria iniciativa (m7). Não carrega estado — é
   * uma chamada; quem escuta decide o que fazer (o painel do mestre só confirma o envio).
   */
  readonly encontroIniciativaPedido$: Observable<
    EncontroIniciativaPedidoDto & { campanhaId: number }
  > = this.encontroIniciativaPedidoSubject.asObservable();
  readonly paginaEsquadraoCriada$ = this.paginaEsquadraoCriadaSubject.asObservable();
  readonly paginaEsquadraoAlterada$ = this.paginaEsquadraoAlteradaSubject.asObservable();
  readonly paginaEsquadraoExcluida$ = this.paginaEsquadraoExcluidaSubject.asObservable();
  /** Presença Yjs (cursor/seleção/identidade) de quem mais edita a mesma página do Esquadrão. */
  readonly presencaEsquadraoCaderno$ = this.presencaEsquadraoSubject.asObservable();

  private readonly presencaQuadroSubject = new Subject<QuadroPresencaRecebidaDto>();
  /** Mãos no quadro de investigação (quadro-06): de outras conexões, nunca a própria. */
  readonly presencaQuadro$ = this.presencaQuadroSubject.asObservable();
  private readonly presencaQuadroPedidaSubject = new Subject<QuadroPresencaPedirDto>();
  /** Alguém chegou ao quadro e pede que os presentes se anunciem. */
  readonly presencaQuadroPedida$ = this.presencaQuadroPedidaSubject.asObservable();

  constructor() {
    effect(() => {
      if (!this.sessaoService.autenticado()) {
        this.desconectar();
      }
    });
  }

  /**
   * Abre a conexão Socket.IO com o JWT da sessão. **Idempotente** enquanto a sessão não muda (chamável
   * por toda tela ao montar). Sem sessão, encerra qualquer conexão aberta e não reconecta (o handshake
   * do gateway exige o token). Se o token trocou (logout → login como outro usuário, sem reload da
   * SPA), **reconecta** com o novo token — senão o socket antigo carregaria a identidade anterior no
   * gateway. Em dev `apiBase` é vazio → `io(undefined)` conecta na **mesma origem** (o `/socket.io` é
   * encaminhado ao backend pelo `proxy.conf.json`); em produção `apiBase` aponta ao Render. (Passar
   * `''` a `io` geraria uma URL inválida — só `undefined` cai no default de mesma origem.)
   */
  conectar(): void {
    const token = this.sessaoService.obterToken();
    if (!token) {
      this.desconectar();
      return;
    }
    if (this.socket && token === this.tokenConectado) {
      return;
    }
    if (this.socket) {
      this.desconectar();
    }

    this.tokenConectado = token;
    this.ativo.set(true);
    this.socket = this.criarSocket(environment.apiBase || undefined, { auth: { token } });

    this.socket.on('connect', () => {
      this.conectado.set(true);
      this.reingressarSalas();
      if (this.jaConectou) {
        this.reconexao.update((contador) => contador + 1);
        this.reconexaoSubject.next();
      }
      this.jaConectou = true;
    });
    this.socket.on('disconnect', () => this.conectado.set(false));

    this.socket.on('ficha:alterada', (ficha: FichaAlteradaDto) =>
      this.fichaAlteradaSubject.next(ficha),
    );
    this.socket.on("ficha-agente:mudou", (evento: FichaAgenteRevisoesDto) =>
      this.fichaAgenteMudouSubject.next(evento),
    );
    this.socket.on('ficha:criada', (resumo: FichaResumoDto) =>
      this.fichaCriadaSubject.next(resumo),
    );
    this.socket.on(
      'ficha:visibilidade-alterada',
      (evento: FichaVisibilidadeAlteradaDto) =>
        this.fichaVisibilidadeAlteradaSubject.next(evento),
    );
    this.socket.on(
      'ficha:recortes-alterados',
      (evento: FichaCampanhaRecortesAlteradosDto) => this.fichaRecortesAlteradosSubject.next(evento),
    );
    this.socket.on('ficha:removida-da-campanha', (evento: FichaCampanhaRemovidaDto) =>
      this.fichaRemovidaDaCampanhaSubject.next(evento),
    );
    this.socket.on('caderno-esquadrao:pagina-criada', (pagina: PaginaCadernoResumoDto) =>
      this.paginaEsquadraoCriadaSubject.next(pagina),
    );
    this.socket.on('caderno-esquadrao:alterado', (evento: PaginaCadernoEsquadraoAlteradaDto) =>
      this.paginaEsquadraoAlteradaSubject.next(evento),
    );
    this.socket.on(
      'caderno-esquadrao:pagina-excluida',
      (evento: { readonly campanhaId: number; readonly paginaId: number }) =>
        this.paginaEsquadraoExcluidaSubject.next(evento),
    );
    this.socket.on('caderno-esquadrao:presenca', (evento: PaginaCadernoEsquadraoPresencaDto) =>
      this.presencaEsquadraoSubject.next(evento),
    );
    this.socket.on('quadro:presenca', (evento: QuadroPresencaRecebidaDto) =>
      this.presencaQuadroSubject.next(evento),
    );
    this.socket.on('quadro:presenca-pedida', (evento: QuadroPresencaPedirDto) =>
      this.presencaQuadroPedidaSubject.next(evento),
    );
    this.socket.on('membro:entrou', (evento: CampanhaMembroEntradaDto) =>
      this.membroEntrouSubject.next(evento),
    );
    this.socket.on('ficha:acesso-revogado', (evento: FichaAcessoRevogadoDto) =>
      this.acessoRevogadoSubject.next(evento),
    );
    this.socket.on('rolagem:recortes-alterados', (evento: RolagemRecortesAlteradosDto) =>
      this.rolagemRecortesAlteradosSubject.next(evento),
    );
    this.socket.on('rolagem:registrada', (rolagem: RolagemResumoDto) =>
      this.rolagemRegistradaSubject.next(rolagem),
    );
    this.socket.on('rolagem:excluida', (rolagem: RolagemExcluidaDto) =>
      this.rolagemExcluidaSubject.next(rolagem),
    );
    this.socket.on('campanha:estado-alterado', (evento: CampanhaEstadoAlteradaDto) =>
      this.estadoAlteradoSubject.next(evento),
    );
    this.socket.on('campanha:inventario-alterado', (evento: CampanhaInventarioAlteradoDto) =>
      this.inventarioAlteradoSubject.next(evento),
    );
    this.socket.on('encontro:alterado', (evento: EncontroAlteradoDto) =>
      this.encontroAlteradoSubject.next(evento),
    );
    this.socket.on('cena:alterada', (evento: CenaAlteradaDto) =>
      this.cenaAlteradaSubject.next(evento),
    );
    this.socket.on("campanha:acesso-alterado", (evento: CampanhaAcessoAlteradoDto) => {
      this.campanhaAcessoAlteradoSubject.next(evento);
      // A conexão removida da sala já não recebe o invalidator amplo da campanha.
      this.rolagemRecortesAlteradosSubject.next({ campanhaId: evento.campanhaId });
    });
    this.socket.on('cena:documento-alterado', (evento: CenaDocumentoAlteradoDto) =>
      this.cenaDocumentoAlteradoSubject.next(evento),
    );
    this.socket.on('documento:alterado', (evento: DocumentoBibliotecaAlteradaDto) =>
      this.documentoAlteradoSubject.next(evento),
    );
    this.socket.on('documento:organizacao-alterada', (evento: DocumentoOrganizacaoAlteradaDto) =>
      this.documentoOrganizacaoAlteradaSubject.next(evento),
    );
    this.socket.on('calendario:alterado', (evento: CalendarioAlteradoDto) =>
      this.calendarioAlteradoSubject.next(evento),
    );
    this.socket.on('documento:leitores', (retrato: DocumentoLeitoresDto) =>
      this.documentoLeitoresSubject.next(retrato),
    );
    // Quadro de investigação (quadro-02): o gateway já manda só o que quem está na sala pode ver.
    this.socket.on('quadro:lugar-alterado', (evento: QuadroLugarEventoDto) =>
      this.quadroLugarAlteradoSubject.next(evento),
    );
    this.socket.on('quadro:item-alterado', (evento: QuadroItemEventoDto) =>
      this.quadroItemAlteradoSubject.next(evento),
    );
    this.socket.on('quadro:fio-alterado', (evento: QuadroFioEventoDto) =>
      this.quadroFioAlteradoSubject.next(evento),
    );
    this.socket.on('quadro:zona-alterada', (evento: QuadroZonaEventoDto) =>
      this.quadroZonaAlteradaSubject.next(evento),
    );
    this.socket.on('quadro:categoria-alterada', (evento: QuadroCategoriaEventoDto) =>
      this.quadroCategoriaAlteradaSubject.next(evento),
    );
    this.socket.on('quadro:removido', (evento: QuadroRemocaoEventoDto) =>
      this.quadroRemovidoSubject.next(evento),
    );
    this.socket.on(
      'encontro:iniciativa-pedido',
      (evento: EncontroIniciativaPedidoDto & { campanhaId: number }) =>
        this.encontroIniciativaPedidoSubject.next(evento),
    );
  }

  /**
   * Ingressa na sala `ficha:<id>` (permissão de visualização §14 é checada pelo gateway). Só emite se
   * já conectado; se ainda não, o `reingressarSalas` do `connect` cobre a sala (evita o join dobrado
   * entre o buffer offline do socket.io e o reingresso).
   */
  entrarSalaFicha(fichaId: number): void {
    if (this.incrementarReferencia(this.referenciasSalasFicha, fichaId) && this.conectado()) {
      this.socket?.emit('ficha:entrar', { id: fichaId });
    }
  }

  /** Ingressa na sala da ficha 5.0.0. Ver `entrarSalaFicha` e `fichaAgenteIngressada$`. */
  entrarSalaFichaAgente(fichaId: number): void {
    if (this.incrementarReferencia(this.referenciasSalasFichaAgente, fichaId) && this.conectado()) {
      this.ingressarSalaFichaAgente(fichaId);
    }
  }

  sairSalaFichaAgente(fichaId: number): void {
    if (this.decrementarReferencia(this.referenciasSalasFichaAgente, fichaId) && this.conectado()) {
      this.socket?.emit("ficha-agente:sair", { id: fichaId });
    }
  }

  /** Ingressa na sala `campanha:<id>` (só membros — checado pelo gateway). Ver `entrarSalaFicha`. */
  entrarSalaCampanha(campanhaId: number): void {
    if (this.incrementarReferencia(this.referenciasSalasCampanha, campanhaId) && this.conectado()) {
      this.ingressarSalaCampanha(campanhaId);
    }
  }

  /**
   * Envia presença Yjs (cursor/seleção/identidade) de uma página do Caderno do Esquadrão para os
   * demais membros da sala `campanha:<id>` (P-039). Efêmera: não é retida aqui, nem reenviada numa
   * reconexão — quem reabre a página cria uma sessão de presença nova. Sem conexão, é descartada
   * silenciosamente (não há fila de reenvio; a próxima renovação do awareness local cobre a perda).
   */
  enviarPresencaEsquadrao(evento: PaginaCadernoEsquadraoPresencaDto): void {
    if (this.conectado()) {
      this.socket?.emit('caderno-esquadrao:presenca', evento);
    }
  }

  /** Efêmera como a do Caderno: sem conexão, é descartada. */
  enviarPresencaQuadro(evento: QuadroPresencaEnviarDto): void {
    if (this.conectado()) {
      this.socket?.emit('quadro:presenca', evento);
    }
  }

  pedirPresencaQuadro(evento: QuadroPresencaPedirDto): void {
    if (this.conectado()) {
      this.socket?.emit('quadro:presenca-pedir', evento);
    }
  }

  /**
   * Informa ao gateway o documento da Biblioteca que esta aba está lendo, ou `null` (m9-09) —
   * presença efêmera que só o mestre recebe (`documento:leitores`). Não é mutação: nada é gravado.
   * Diferente da presença do Caderno, não é descartada sem conexão: antes do primeiro `connect` o
   * socket.io guarda o envio e o entrega ao conectar (o gateway valida a campanha por conta própria,
   * sem depender da sala). Numa reconexão, quem lê informa de novo (`reconexao$`), porque o backend
   * perdeu o estado do socket antigo.
   */
  informarLeitura(campanhaId: number, documentoId: number | null): void {
    const leitura: DocumentoLeituraInformarDto = { campanhaId, documentoId };
    this.socket?.emit('documento:leitura', leitura);
  }

  /** Esquece a sala `ficha:<id>` (ao sair da tela) — para não reingressar nela numa reconexão. */
  sairSalaFicha(fichaId: number): void {
    if (this.decrementarReferencia(this.referenciasSalasFicha, fichaId) && this.conectado()) {
      this.socket?.emit('ficha:sair', { id: fichaId });
    }
  }

  /** Esquece a sala `campanha:<id>` (ao sair da tela) — para não reingressar nela numa reconexão. */
  sairSalaCampanha(campanhaId: number): void {
    if (this.decrementarReferencia(this.referenciasSalasCampanha, campanhaId) && this.conectado()) {
      this.socket?.emit('campanha:sair', { id: campanhaId });
    }
  }

  /** Encerra a conexão e limpa o estado de salas (ex.: logout). */
  desconectar(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.tokenConectado = null;
    this.jaConectou = false;
    this.conectado.set(false);
    this.ativo.set(false);
    this.referenciasSalasFicha.clear();
    this.referenciasSalasCampanha.clear();
    this.referenciasSalasFichaAgente.clear();
  }

  /** Reingressa em todas as salas conhecidas — chamado a cada `connect` (inicial e reconexão). */
  private reingressarSalas(): void {
    for (const fichaId of this.referenciasSalasFicha.keys()) {
      this.socket?.emit('ficha:entrar', { id: fichaId });
    }
    for (const campanhaId of this.referenciasSalasCampanha.keys()) {
      this.ingressarSalaCampanha(campanhaId);
    }
    for (const fichaId of this.referenciasSalasFichaAgente.keys()) {
      this.ingressarSalaFichaAgente(fichaId);
    }
  }

  private ingressarSalaFichaAgente(fichaId: number): void {
    const { socket } = this;
    socket?.emit("ficha-agente:entrar", { id: fichaId }, (resultado: { sucesso: boolean }) => {
      if (resultado?.sucesso && socket === this.socket
        && this.referenciasSalasFichaAgente.has(fichaId)) {
        this.fichaAgenteIngressadaSubject.next(fichaId);
      }
    });
  }

  private ingressarSalaCampanha(campanhaId: number): void {
    const socket = this.socket;
    socket?.emit('campanha:entrar', { id: campanhaId }, (resultado: { sucesso: boolean }) => {
      if (resultado?.sucesso && socket === this.socket && this.conectado()
        && this.referenciasSalasCampanha.has(campanhaId)) {
        this.campanhaIngressadaSubject.next(campanhaId);
        this.rolagemRecortesAlteradosSubject.next({ campanhaId });
      }
    });
  }

  private incrementarReferencia(referencias: Map<number, number>, id: number): boolean {
    const quantidade = referencias.get(id) ?? 0;
    referencias.set(id, quantidade + 1);
    return quantidade === 0;
  }

  private decrementarReferencia(referencias: Map<number, number>, id: number): boolean {
    const quantidade = referencias.get(id);
    if (!quantidade) {
      return false;
    }
    if (quantidade === 1) {
      referencias.delete(id);
      return true;
    }
    referencias.set(id, quantidade - 1);
    return false;
  }

  /** Repassa localmente uma exclusão que este cliente acabou de fazer pelo REST (ver `rolagemExcluida$`). */
  notificarRolagemExcluida(rolagem: RolagemExcluidaDto): void {
    this.rolagemExcluidaSubject.next(rolagem);
  }
}
