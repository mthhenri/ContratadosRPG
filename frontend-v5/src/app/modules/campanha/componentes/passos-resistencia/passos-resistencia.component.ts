import { Component, input, output } from "@angular/core";

import { Passo } from "../../../ficha/componentes/passo/passo.component";
import {
  lerResistencia, listarCamposResistencia, mudarResistencia, type CampoResistencia,
  type ResistenciasInimigo,
} from "../../resistencias-inimigo";

/** As resistências de um inimigo, uma por campo. Um tipo abaixo de zero é Fraqueza. */
@Component({
  selector: "app-passos-resistencia",
  imports: [Passo],
  template: `
    <div class="formulario__dupla">
      @for (campo of campos(); track campo.nome) {
        <app-passo
          [rotulo]="campo.nome"
          [min]="campo.tipo ? -999 : 0"
          [valor]="lerResistencia(resistencias(), campo.tipo)"
          (mudou)="mudar(campo, $event)"
        />
      }
    </div>
  `,
  styleUrl: "../../../ficha/componentes/formulario-ficha.scss",
})
export class PassosResistencia {
  readonly resistencias = input.required<ResistenciasInimigo>();
  readonly campos = input(listarCamposResistencia());
  readonly mudou = output<ResistenciasInimigo>();

  protected readonly lerResistencia = lerResistencia;

  protected mudar({ tipo }: CampoResistencia, valor: number): void {
    this.mudou.emit(mudarResistencia(this.resistencias(), valor, tipo));
  }
}
