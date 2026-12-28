import { Component, input } from "@angular/core";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";

/** Um aviso ao lado do que ele explica, com o que resolve em `[avisoAcoes]`. Nunca impede nada. */
@Component({
  selector: "app-aviso-ficha",
  imports: [Icone],
  template: `
    <app-icone class="aviso__icone" [nome]="icone()" />
    <div class="aviso__texto"><ng-content /></div>
    <div class="aviso__acoes"><ng-content select="[avisoAcoes]" /></div>
  `,
  styleUrl: "./aviso-ficha.component.scss",
  host: { "[class.aviso--vida]": "tom() === 'vida'", role: "status" },
})
export class AvisoFicha {
  readonly tom = input<"aviso" | "vida">("aviso");
  readonly icone = input<IconeNome>("alerta");
}
