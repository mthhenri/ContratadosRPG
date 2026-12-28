import { inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { filter } from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { CampanhaAberta } from "./campanha-aberta";
import { CombateDaCampanha } from "./combate-da-campanha";

/** O pedido do Mestre chega à mesa inteira; o aviso é só para quem tem agente sem Iniciativa. */
export function avisarIniciativaPedida(detalhe: string): void {
  const aberta = inject(CampanhaAberta);
  const estado = inject(CombateDaCampanha);
  const notificacoes = inject(NotificacaoService);
  inject(TempoRealService).encontroIniciativaPedido$.pipe(
    filter(({ campanhaId }) => campanhaId === aberta.id() && !aberta.ehMestre()),
    filter(() => [...aberta.minhasFichas()]
      .some((fichaId) => estado.achar(fichaId)?.semIniciativa)),
    takeUntilDestroyed(),
  ).subscribe(() => notificacoes.notificar({
    severidade: "informacao", resumo: "O Mestre pediu a Iniciativa", detalhe,
  }));
}
