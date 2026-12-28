import { computed, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { CenaResumoDto } from "@contratados-rpg/shared/dtos/cena";
import { CenaStatusEnum, type CenaTipoEnum } from "@contratados-rpg/shared/enums";
import {
  catchError, debounceTime, EMPTY, filter, finalize, firstValueFrom, map, merge, Subject,
  switchMap, tap, type Observable,
} from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { ConfirmacaoService } from "../../shared/ui/confirmacao/confirmacao.service";
import { CenaService } from "./cena.service";

/** Uma troca de cena gera dois avisos, o da que encerrou e o da que abriu. */
const ESPERA_DOS_AVISOS = 120;

export type CenaNomeada = Pick<CenaResumoDto, "id" | "nome">;

/** As cenas da campanha aberta, sempre em dia. O jogador só recebe a que está em andamento. */
@Injectable()
export class CenasDaCampanha {
  private readonly servico = inject(CenaService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly confirmacao = inject(ConfirmacaoService);

  private readonly leituras = new Subject<void>();
  private readonly campanhaId = signal(0);
  private readonly _cenas = signal<readonly CenaResumoDto[] | null>(null);
  private readonly mudancas = signal(0);

  /** `null` até a primeira resposta. */
  readonly cenas = this._cenas.asReadonly();
  readonly emOperacao = computed(() => this.mudancas() > 0);
  readonly ativa = computed((): CenaResumoDto | null =>
    this.listarPor(CenaStatusEnum.ATIVA)[0] ?? null);
  readonly planejadas = computed(() => this.listarPor(CenaStatusEnum.PLANEJADA));
  readonly encerradas = computed(() => this.listarPor(CenaStatusEnum.ENCERRADA));

  constructor() {
    this.leituras.pipe(
      debounceTime(ESPERA_DOS_AVISOS), switchMap(() => this.ler()), takeUntilDestroyed(),
    ).subscribe();
    const { tempoReal } = this;
    merge(
      tempoReal.cenaAlterada$.pipe(map(({ campanhaId }) => campanhaId)),
      tempoReal.campanhaIngressada$,
      tempoReal.reconexao$.pipe(map(() => this.campanhaId())),
    ).pipe(filter((id) => id === this.campanhaId()), takeUntilDestroyed())
      .subscribe(() => this.leituras.next());
  }

  /** Quem abre a página é que entra na sala da campanha. */
  abrir(campanhaId: number): void {
    this.campanhaId.set(campanhaId);
    this._cenas.set(null);
    this.ler().subscribe();
  }

  reler(): void {
    this.leituras.next();
  }

  /** Sobe ou desce uma planejada um lugar. */
  mover({ id }: CenaNomeada, passo: -1 | 1): void {
    const ordem = this.planejadas().map((cena) => cena.id);
    const de = ordem.indexOf(id);
    const para = de + passo;
    if (de < 0 || para < 0 || para >= ordem.length || this.emOperacao()) return;
    [ordem[de], ordem[para]] = [ordem[para], ordem[de]];
    this.mudancas.update((quantas) => quantas + 1);
    this.servico.ordenar(this.campanhaId(), ordem).pipe(
      finalize(() => this.mudancas.update((quantas) => quantas - 1)),
    ).subscribe({
      next: (cenas) => this._cenas.set(cenas),
      // O aviso geral já diz o que houve; a leitura mostra a ordem que ficou.
      error: () => this.leituras.next(),
    });
  }

  /** Abre a cena para a mesa. Se outra está em andamento, pergunta antes, porque ela encerra. */
  async abrirCena({ id, nome }: CenaNomeada): Promise<boolean> {
    const ativa = this.ativa();
    if (!ativa) return this.mandar(this.servico.abrir(id));
    return this.confirmacao.confirmar({
      titulo: "Abrir cena",
      mensagem: `Abrir ${nome} encerra a cena em andamento, ${ativa.nome}.`,
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Abrir",
      aoConfirmar: () => this.executar(this.servico.abrir(id)),
    });
  }

  encerrarCena({ id, nome }: CenaNomeada): Promise<boolean> {
    return this.confirmacao.confirmar({
      titulo: "Encerrar cena",
      mensagem: `Encerrar ${nome}? Ela vai para as encerradas e só dá para ler. Os inimigos dela `
        + "saem da mesa, e a Vida dos agentes fica como está.",
      entidade: nome,
      rotuloConfirmar: "Encerrar",
      aoConfirmar: () => this.executar(this.servico.encerrar(id)),
    });
  }

  trocarTipo(id: number, tipo: CenaTipoEnum): Promise<boolean> {
    return this.mandar(this.servico.trocarTipo(id, tipo));
  }

  private async mandar(pedido: Observable<unknown>): Promise<boolean> {
    try {
      await this.executar(pedido);
      return true;
    } catch {
      return false;
    }
  }

  private async executar(pedido: Observable<unknown>): Promise<void> {
    this.mudancas.update((quantas) => quantas + 1);
    try {
      await firstValueFrom(pedido);
    } finally {
      this.mudancas.update((quantas) => quantas - 1);
      this.leituras.next();
    }
  }

  private ler(): Observable<unknown> {
    const campanhaId = this.campanhaId();
    if (!campanhaId) return EMPTY;
    return this.servico.listar(campanhaId).pipe(
      filter(() => campanhaId === this.campanhaId()),
      tap((cenas) => this._cenas.set(cenas)),
      catchError(() => EMPTY),
    );
  }

  private listarPor(status: CenaStatusEnum): readonly CenaResumoDto[] {
    return (this._cenas() ?? []).filter((cena) => cena.status === status);
  }
}
