import { computed, DestroyRef, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type {
  CampanhaIdentidadeSeguraDto, CampanhaMembroResumoDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type { CenaRecuperadaDto } from "@contratados-rpg/shared/dtos/cena";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import type { FichaResumoDto } from "@contratados-rpg/shared/dtos/ficha";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import {
  catchError, debounceTime, EMPTY, filter, forkJoin, map, merge, Subject, switchMap, tap,
  type Observable,
} from "rxjs";

import { SessaoService } from "../../core/services/sessao.service";
import { TempoRealService } from "../../core/services/tempo-real.service";
import { CenaService } from "../cena/cena.service";
import { type AgenteListado, montarAgentesListados } from "../ficha/acervo.service";
import { juntarAgentes } from "./agentes-da-campanha";
import { CampanhaProjecaoService, ROLAGENS_POR_VEZ } from "./campanha-projecao.service";
import { type FalhaDaCampanha, lerFalhaDaCampanha } from "./falha-da-campanha";

/** Uma mudança costuma gerar mais de um aviso; juntos, eles viram uma leitura só. */
const ESPERA_DOS_AVISOS = 120;

interface Projecao {
  readonly campanha: CampanhaIdentidadeSeguraDto;
  readonly membros: readonly CampanhaMembroResumoDto[];
  readonly fichas: readonly FichaResumoDto[];
  readonly rolagens: readonly RolagemResumoDto[];
  readonly temMais: boolean;
  readonly encontroAtivo: EncontroRecuperadoDto | null;
  /** A cena em andamento. O combate dela vem à parte, no recorte de quem a vê. */
  readonly cena: Pick<CenaRecuperadaDto, "id" | "nome" | "tipo"> | null;
}

/**
 * A campanha como um espectador ou um jogador a vê. Quem está na frente da tela pode ser o Mestre, e
 * os avisos do tempo real chegam com o que ele pode ver: aqui eles só pedem outra leitura, e nada do
 * que trazem vai para a tela.
 */
@Injectable()
export class ProjecaoDaCampanha {
  private readonly servico = inject(CampanhaProjecaoService);
  private readonly cenas = inject(CenaService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  private readonly pedidos = new Subject<void>();
  private readonly _id = signal(0);
  /** De quem é a visão. `null` é o espectador. */
  private readonly _alvo = signal<number | null>(null);
  private readonly quantas = signal(ROLAGENS_POR_VEZ);
  private readonly _projecao = signal<Projecao | null>(null);
  private readonly _falha = signal<FalhaDaCampanha | null>(null);

  readonly falha = this._falha.asReadonly();
  readonly campanha = computed(() => this._projecao()?.campanha ?? null);
  readonly cena = computed(() => this._projecao()?.cena ?? null);
  readonly membros = computed(() => this._projecao()?.membros ?? []);
  /** O combate aberto, no recorte da pessoa de quem é a visão. */
  readonly combate = computed(() => this._projecao()?.encontroAtivo ?? null);
  readonly rolagens = computed(() => this._projecao()?.rolagens ?? []);
  readonly temMais = computed(() => this._projecao()?.temMais ?? false);
  /** Quem olha é o Mestre, conferindo o que os outros veem. */
  readonly ehPrevia = computed(() => this._alvo() !== null || Boolean(this._projecao()?.membros
    .some(({ usuarioId, papel }) => usuarioId === this.usuarioId
      && papel === TipoCampanhaMembroPapelEnum.MESTRE)));
  readonly nomeAlvo = computed(() => this._projecao()?.membros
    .find(({ usuarioId }) => usuarioId === this._alvo())?.nome ?? "");
  readonly agentes = computed(() => {
    const projecao = this._projecao();
    if (!projecao) return [];
    const abertos: readonly AgenteListado[] = montarAgentesListados(projecao.fichas);
    const agentes = juntarAgentes(projecao.membros, abertos, this._alvo() ?? 0);
    // O espectador só conhece os agentes que a API abriu para ele.
    return this._alvo() === null ? agentes.filter(({ aberto }) => aberto) : agentes;
  });

  constructor() {
    this.pedidos.pipe(
      debounceTime(ESPERA_DOS_AVISOS), switchMap(() => this.ler()), takeUntilDestroyed(),
    ).subscribe();
    this.ouvirAvisos();
    inject(DestroyRef).onDestroy(() => this.sair());
  }

  abrir(id: number, usuarioAlvoId: number | null): void {
    this.sair();
    this._id.set(id);
    this._alvo.set(usuarioAlvoId);
    this.quantas.set(ROLAGENS_POR_VEZ);
    this._projecao.set(null);
    this._falha.set(null);
    this.tempoReal.conectar();
    this.tempoReal.entrarSalaCampanha(id);
    this.ler().subscribe();
  }

  carregarMais(): void {
    this.quantas.update((quantas) => quantas + ROLAGENS_POR_VEZ);
    this.pedidos.next();
  }

  private sair(): void {
    if (this._id()) this.tempoReal.sairSalaCampanha(this._id());
  }

  private ouvirAvisos(): void {
    const { tempoReal } = this;
    merge(
      merge(
        tempoReal.campanhaAcessoAlterado$, tempoReal.cenaAlterada$, tempoReal.fichaCriada$,
        tempoReal.fichaRecortesAlterados$,
        tempoReal.fichaRemovidaDaCampanha$, tempoReal.fichaVisibilidadeAlterada$,
        tempoReal.membroEntrou$, tempoReal.rolagemExcluida$, tempoReal.rolagemRecortesAlterados$,
        tempoReal.rolagemRegistrada$,
      ).pipe(filter(({ campanhaId }) => campanhaId === this._id())),
      tempoReal.encontroAlterado$.pipe(
        filter(({ encontro }) => encontro.campanhaId === this._id()),
      ),
      tempoReal.campanhaIngressada$.pipe(filter((id) => id === this._id())),
      tempoReal.reconexao$,
    ).pipe(takeUntilDestroyed()).subscribe(() => this.pedidos.next());
  }

  private ler(): Observable<unknown> {
    const [id, alvo] = [this._id(), this._alvo()];
    if (!id) return EMPTY;
    const leitura: Observable<Projecao> = alvo === null
      ? this.servico.recuperarPainelEspectador(id, this.quantas()).pipe(
        map(({ rolagens, ...painel }) => ({
          ...painel, rolagens: rolagens.itens, temMais: rolagens.totalItens > rolagens.itens.length,
          cena: painel.cenaAtiva ?? null,
        })))
      : forkJoin({
        previa: this.servico.recuperarPreviaJogador(id, alvo), cena: this.cenas.recuperarAtiva(id),
      }).pipe(map(({ previa, cena }) => ({ ...previa, cena, temMais: false })));
    return leitura.pipe(
      filter(() => id === this._id() && alvo === this._alvo()),
      tap((projecao) => {
        this._projecao.set(projecao);
        this._falha.set(null);
      }),
      catchError((erro: unknown) => {
        const falha = lerFalhaDaCampanha(erro);
        // Sem internet, fica o que já estava. Sem acesso, nada do que era dela continua à vista.
        if (falha !== "SEM_CONEXAO") this._projecao.set(null);
        if (!this._projecao()) this._falha.set(falha);
        return EMPTY;
      }),
    );
  }
}
