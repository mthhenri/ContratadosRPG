import { Component, input, output } from "@angular/core";
import { PATENTES } from "@contratados-rpg/shared/motores/v5/carreira";
import type { PatenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Modal } from "../../../../shared/ui/modal/modal.component";
import { formatarDinheiro } from "../../formatar-numero";

/** Cada patente vai até o ponto antes da seguinte; a última não acaba. */
const LINHAS = PATENTES.map((patente, indice) => {
  const proxima = PATENTES[indice + 1];
  return {
    ...patente,
    faixa: proxima
      ? `Prestígio ${patente.prestigioMinimo} a ${proxima.prestigioMinimo - 1}`
      : `Prestígio ${patente.prestigioMinimo} ou mais`,
    salario: formatarDinheiro(patente.salario),
  };
});

/** As patentes, com o que cada uma dá, e a do agente marcada. */
@Component({
  selector: "app-janela-patentes",
  imports: [Modal],
  template: `
    <app-modal
      titulo="Patentes"
      largura="min(92vw, 560px)"
      posicao="inferior"
      [aberto]="aberto()"
      (fechou)="fechou.emit()"
    >
      @if (aberto()) {
        <ol class="patentes">
          @for (linha of linhas; track linha.patente) {
            <li class="patentes__linha" [class.patentes__linha--atual]="linha.patente === atual()">
              <strong class="patentes__nome">{{ linha.nome }}</strong>
              <span class="patentes__faixa">{{ linha.faixa }}</span>
              <span class="patentes__libera">
                Salário {{ linha.salario }}, empilhamentos {{ linha.empilhamentos }},
                {{ linha.vagas }} vagas por item
              </span>
            </li>
          }
        </ol>
      }
    </app-modal>
  `,
  styleUrl: "./janela-patentes.component.scss",
})
export class JanelaPatentes {
  readonly aberto = input.required<boolean>();
  readonly atual = input.required<PatenteEnum>();
  readonly fechou = output<void>();

  protected readonly linhas = LINHAS;
}
