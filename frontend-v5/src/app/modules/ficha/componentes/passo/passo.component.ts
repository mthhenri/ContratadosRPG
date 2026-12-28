import { Component, input, output } from "@angular/core";

import { StepInput } from "../../../../shared/ui/stepper/step-input.component";

/** Um número com menos e mais, e o nome dele à vista. */
@Component({
  selector: "app-passo",
  imports: [StepInput],
  template: `
    <div class="formulario__grupo">
      <span class="formulario__rotulo" aria-hidden="true">{{ rotulo() }}</span>
      <app-step-input
        [ariaRotulo]="rotulo()"
        [min]="min()"
        [max]="max()"
        [valorExterno]="valor()"
        (valorAlterado)="mudou.emit($event)"
      />
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class Passo {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<number>();
  readonly min = input(0);
  readonly max = input(999);
  readonly mudou = output<number>();
}
