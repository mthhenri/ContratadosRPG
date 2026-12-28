import { inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import { catchError, filter, merge, of, Subject, switchMap, type Observable } from "rxjs";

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
  private readonly _itens = signal<readonly RolagemResumoDto[]>([]);
  private readonly _carregando = signal(true);

  readonly itens = this._itens.asReadonly();
  readonly carregando = this._carregando.asReadonly();

  constructor() {
    this.pedidos.pipe(
      switchMap(() => this.servico.listarPorCampanha(this.campanhaId).pipe(
        // Sem resposta, fica o que já estava; a volta da conexão lê de novo.
        catchError(() => of([])),
      )),
      takeUntilDestroyed(),
    ).subscribe((lidas) => {
      this._itens.update((atuais) => mesclarFeedRolagens(lidas, atuais, this.excluidas));
      this._carregando.set(false);
    });
    this.ouvirAvisos();
  }

  abrir(campanhaId: number): void {
    this.campanhaId = campanhaId;
    this._itens.set([]);
    this._carregando.set(true);
    this.pedidos.next();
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
      .subscribe(() => this.abrir(this.campanhaId));
    merge(
      tempoReal.reconexao$, tempoReal.campanhaIngressada$.pipe(filter((id) => id === this.campanhaId)),
    ).pipe(filter(() => this.campanhaId > 0), takeUntilDestroyed())
      .subscribe(() => this.pedidos.next());
  }
}
