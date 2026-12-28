import { HttpErrorResponse } from "@angular/common/http";
import { computed, DestroyRef, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type {
  CampanhaMembroFichaResumoDto,
  CampanhaMembroResumoDto,
  CampanhaRecuperadaDto,
} from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import {
  buffer, catchError, concatMap, debounceTime, EMPTY, filter, forkJoin, map, merge, of, Subject,
  tap, type Observable,
} from "rxjs";

import { SessaoService } from "../../core/services/sessao.service";
import { TempoRealService } from "../../core/services/tempo-real.service";
import type { AgenteListado } from "../ficha/acervo.service";
import { CampanhaService } from "./campanha.service";

/** Um agente da campanha. Sem acesso à ficha, só chegam o nome, a formação e as condições dela. */
export interface AgenteDaCampanha {
  readonly membro: CampanhaMembroResumoDto;
  readonly resumo: CampanhaMembroFichaResumoDto;
  readonly aberto: AgenteListado | null;
}

/** Por que a campanha não abriu. O 409 é a resposta da API a quem é membro de uma campanha 4.1.4. */
export type FalhaDaCampanha = "SEM_ACESSO" | "OUTRA_VERSAO" | "SEM_CONEXAO";
const FALHAS_POR_STATUS: Readonly<Record<number, FalhaDaCampanha>> = {
  403: "SEM_ACESSO", 404: "SEM_ACESSO", 409: "OUTRA_VERSAO",
};

export type ParteDaCampanha = "CAMPANHA" | "MEMBROS" | "AGENTES";
const TUDO: readonly ParteDaCampanha[] = ["CAMPANHA", "MEMBROS", "AGENTES"];
/** Uma mudança costuma gerar mais de um aviso; juntos, eles viram uma leitura só. */
const ESPERA_DOS_AVISOS = 120;

/** A campanha aberta na página: carrega, acompanha os avisos e relê só a parte que mudou. */
@Injectable()
export class CampanhaAberta {
  private readonly servico = inject(CampanhaService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  private readonly pedidos = new Subject<readonly ParteDaCampanha[]>();
  private readonly _id = signal(0);
  private readonly _campanha = signal<CampanhaRecuperadaDto | null>(null);
  private readonly _membros = signal<readonly CampanhaMembroResumoDto[]>([]);
  private readonly _agentes = signal<readonly AgenteListado[]>([]);
  private readonly _falha = signal<FalhaDaCampanha | null>(null);

  readonly id = this._id.asReadonly();
  readonly campanha = this._campanha.asReadonly();
  readonly membros = this._membros.asReadonly();
  readonly falha = this._falha.asReadonly();

  readonly papel = computed(() =>
    this._membros().find(({ usuarioId }) => usuarioId === this.usuarioId)?.papel ?? null);
  readonly ehMestre = computed(() => this.papel() === TipoCampanhaMembroPapelEnum.MESTRE);

  /** Os agentes de todos, os de quem entrou primeiro. */
  readonly agentes = computed<readonly AgenteDaCampanha[]>(() => {
    const abertos = new Map(this._agentes().map((agente) => [agente.id, agente]));
    const todos = this._membros().flatMap((membro) => membro.fichas.map((resumo) => ({
      membro, resumo, aberto: abertos.get(resumo.id) ?? null,
    })));
    const meu = ({ membro }: AgenteDaCampanha) => Number(membro.usuarioId === this.usuarioId);
    return todos.sort((um, outro) =>
      meu(outro) - meu(um) || um.resumo.nome.localeCompare(outro.resumo.nome, "pt-BR"));
  });

  constructor() {
    this.pedidos.pipe(
      buffer(this.pedidos.pipe(debounceTime(ESPERA_DOS_AVISOS))),
      // Uma de cada vez: cortar a leitura dos membros porque chegou um aviso de ficha perderia uma.
      concatMap((avisos) => this.ler(new Set(avisos.flat()))),
      takeUntilDestroyed(),
    ).subscribe();
    this.ouvirAvisos();
    inject(DestroyRef).onDestroy(() => this.sair());
  }

  ehMeu({ membro }: AgenteDaCampanha): boolean {
    return membro.usuarioId === this.usuarioId;
  }

  abrir(id: number): void {
    this.sair();
    this._id.set(id);
    this._campanha.set(null);
    this._falha.set(null);
    this.tempoReal.conectar();
    this.tempoReal.entrarSalaCampanha(id);
    this.ler(new Set(TUDO)).subscribe();
  }

  /** Relê depois de uma mudança feita aqui, sem depender do aviso. */
  reler(...partes: readonly ParteDaCampanha[]): void {
    this.pedidos.next(partes.length ? partes : TUDO);
  }

  private sair(): void {
    if (this._id()) this.tempoReal.sairSalaCampanha(this._id());
  }

  private ouvirAvisos(): void {
    const { tempoReal } = this;
    const daqui = <T extends { readonly campanhaId: number | null }>(avisos: Observable<T>) =>
      avisos.pipe(filter(({ campanhaId }) => campanhaId === this._id()));
    const partes = (...lista: readonly ParteDaCampanha[]) => map(() => lista);
    merge(
      daqui(tempoReal.membroEntrou$).pipe(partes("MEMBROS")),
      daqui(tempoReal.campanhaAcessoAlterado$).pipe(partes(...TUDO)),
      daqui(tempoReal.fichaCriada$).pipe(partes("MEMBROS", "AGENTES")),
      daqui(tempoReal.fichaRemovidaDaCampanha$).pipe(partes("MEMBROS", "AGENTES")),
      daqui(tempoReal.fichaVisibilidadeAlterada$).pipe(partes("MEMBROS", "AGENTES")),
      daqui(tempoReal.fichaRecortesAlterados$).pipe(map(({ fichas, membros }): readonly ParteDaCampanha[] => [
        ...(fichas ? ["AGENTES" as const] : []), ...(membros ? ["MEMBROS" as const] : []),
      ])),
      // O que mudou entre a primeira leitura e a entrada na sala não gerou aviso para esta página.
      tempoReal.campanhaIngressada$.pipe(
        filter((id) => id === this._id()), partes("MEMBROS", "AGENTES"),
      ),
      tempoReal.reconexao$.pipe(partes(...TUDO)),
    ).pipe(takeUntilDestroyed()).subscribe((lista) => this.pedidos.next(lista));
  }

  private ler(partes: ReadonlySet<ParteDaCampanha>): Observable<unknown> {
    const id = this._id();
    if (!id) return EMPTY;
    const quando = <T>(parte: ParteDaCampanha, pedido: () => Observable<T>) =>
      (partes.has(parte) ? pedido() : of(null));
    return forkJoin({
      campanha: quando("CAMPANHA", () => this.servico.recuperar(id)),
      membros: quando("MEMBROS", () => this.servico.listarMembros(id)),
      agentes: quando("AGENTES", () => this.servico.listarAgentes(id)),
    }).pipe(
      filter(() => id === this._id()),
      tap(({ campanha, membros, agentes }) => {
        if (membros) this._membros.set(membros);
        if (agentes) this._agentes.set(agentes);
        if (campanha) this._campanha.set(campanha);
        this._falha.set(null);
      }),
      catchError((erro: unknown) => {
        if (id !== this._id()) return EMPTY;
        const status = erro instanceof HttpErrorResponse ? erro.status : 0;
        const recusa = FALHAS_POR_STATUS[status];
        // Uma leitura que falhou no meio não apaga o que já está na tela.
        if (recusa) this._campanha.set(null);
        if (recusa || !this._campanha()) this._falha.set(recusa ?? "SEM_CONEXAO");
        return EMPTY;
      }),
    );
  }
}
