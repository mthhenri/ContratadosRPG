import { inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import {
  ROLAGEM_FEED_LIMITE_MAXIMO, ROLAGEM_FEED_LIMITE_PADRAO,
} from "@contratados-rpg/shared/validators";
import { catchError, filter, map, merge, of, Subject, switchMap, type Observable } from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { mesclarFeedRolagens } from "../../shared/rolagem-feed.util";
import { RolagemService } from "../ficha/rolagem.service";

/** O histórico de rolagens de quem joga ou mestra. A API já tira as privadas dos outros. */
@Injectable()
export class RolagensDaCampanha {
  private readonly servico = inject(RolagemService);
  private readonly tempoReal = inject(TempoRealService);

  private readonly pedidos = new Subject<void>();
  private readonly excluidas = new Set<number>();
  private campanhaId = 0;
  /** Quantas rolagens a tela pede; "Carregar mais" soma outra leva. */
  private quantas = ROLAGEM_FEED_LIMITE_PADRAO;
  private readonly _itens = signal<readonly RolagemResumoDto[]>([]);
  private readonly _carregando = signal(true);
  private readonly _carregandoMais = signal(false);
  private readonly _temMais = signal(false);

  readonly itens = this._itens.asReadonly();
  readonly carregando = this._carregando.asReadonly();
  readonly carregandoMais = this._carregandoMais.asReadonly();
  readonly temMais = this._temMais.asReadonly();

  constructor() {
    this.pedidos.pipe(
      switchMap(() => this.ler()),
      takeUntilDestroyed(),
    ).subscribe((leitura) => {
      if (leitura) {
        this._itens.update((atuais) => mesclarFeedRolagens(leitura.lidas, atuais, this.excluidas));
        this._temMais.set(leitura.temMais);
      }
      this._carregando.set(false);
      this._carregandoMais.set(false);
    });
    this.ouvirAvisos();
  }

  abrir(campanhaId: number): void {
    this.campanhaId = campanhaId;
    this.quantas = ROLAGEM_FEED_LIMITE_PADRAO;
    this.reler();
  }

  carregarMais(): void {
    this.quantas = Math.min(this.quantas + ROLAGEM_FEED_LIMITE_PADRAO, ROLAGEM_FEED_LIMITE_MAXIMO);
    this._carregandoMais.set(true);
    this.pedidos.next();
  }

  /** Esquece a lista e lê de novo a mesma quantidade. */
  private reler(): void {
    this._itens.set([]);
    this._temMais.set(false);
    this._carregando.set(true);
    this.pedidos.next();
  }

  /** `null` quando não houve resposta: fica o que já estava, e a volta da conexão lê de novo. */
  private ler() {
    const quantas = this.quantas;
    // Uma a mais do que se mostra: se ela vier, há mais para carregar.
    const limite = Math.min(quantas + 1, ROLAGEM_FEED_LIMITE_MAXIMO);
    return this.servico.listarPorCampanha(this.campanhaId, limite).pipe(
      map((lidas) => ({ lidas: lidas.slice(0, quantas), temMais: lidas.length > quantas })),
      catchError(() => of(null)),
    );
  }

  private ouvirAvisos(): void {
    const { tempoReal } = this;
    const daqui = <T extends { readonly campanhaId: number | null }>(avisos: Observable<T>) =>
      avisos.pipe(filter(({ campanhaId }) => campanhaId === this.campanhaId), takeUntilDestroyed());
    daqui(tempoReal.rolagemRegistrada$).subscribe((rolagem) =>
      this._itens.update((atuais) => mesclarFeedRolagens([rolagem], atuais, this.excluidas)));
    daqui(tempoReal.rolagemExcluida$).subscribe(({ id }) => {
      this.excluidas.add(id);
      this._itens.update((atuais) => atuais.filter((rolagem) => rolagem.id !== id));
    });
    // O dono de uma rolagem passou a ser reservado, ou deixou de ser: a lista antiga não vale mais.
    daqui(tempoReal.rolagemRecortesAlterados$)
      .subscribe(() => this.reler());
    merge(
      tempoReal.reconexao$, tempoReal.campanhaIngressada$.pipe(filter((id) => id === this.campanhaId)),
    ).pipe(filter(() => this.campanhaId > 0), takeUntilDestroyed())
      .subscribe(() => this.pedidos.next());
  }
}
