import { Component, computed, input, output } from "@angular/core";
import {
  DEFINICAO_CREDITO, FAIXAS_CREDITO, PATENTES, REGRAS_CREDITO,
} from "@contratados-rpg/shared/motores/v5/carreira";
import type { PatenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Modal } from "../../../../shared/ui/modal/modal.component";

/** O que o Limite de Crédito da patente paga, as regras dele e as faixas das outras. */
@Component({
  selector: "app-janela-credito",
  imports: [Modal],
  templateUrl: "./janela-credito.component.html",
  styleUrl: "./janela-credito.component.scss",
})
export class JanelaCredito {
  readonly aberto = input.required<boolean>();
  readonly patente = input.required<PatenteEnum>();
  readonly fechou = output<void>();

  protected readonly DEFINICAO = DEFINICAO_CREDITO;
  protected readonly REGRAS = REGRAS_CREDITO;
  protected readonly faixas = computed(() => PATENTES.map(({ patente, nome, limiteCredito }) => ({
    ...FAIXAS_CREDITO.find(({ limite }) => limite === limiteCredito)!,
    patente: nome,
    sua: patente === this.patente(),
  })));
  protected readonly sua = computed(() => this.faixas().find(({ sua }) => sua)!);
}
