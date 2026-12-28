import { inject, Injectable } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RolagemVisibilidadeEnum } from "@contratados-rpg/shared/enums";
import { catchError, EMPTY, filter, mergeMap } from "rxjs";

import { FichaAgenteStore } from "./ficha-agente.store";
import { JogoAgente } from "./jogo-agente";
import { RolagemService } from "./rolagem.service";

/** Leva o que foi rolado na ficha aberta para o histórico da campanha. */
@Injectable()
export class RegistroRolagens {
  private readonly servico = inject(RolagemService);
  private readonly store = inject(FichaAgenteStore);

  constructor() {
    inject(JogoAgente).rolada$.pipe(
      filter(({ resultado }) => Boolean(resultado && this.store.aberta())),
      mergeMap(({ titulo, detalhe, privada, resultado }) =>
        this.servico.registrar(this.store.aberta()!.id, {
          rotulo: titulo, formula: detalhe || null, resultado: resultado!,
          visibilidade: privada
            ? RolagemVisibilidadeEnum.PRIVADA : RolagemVisibilidadeEnum.PUBLICA,
        // Quem rolou já viu o resultado: sem conexão, só o histórico fica sem esta.
        }).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe();
  }
}
