import { Component, input } from "@angular/core";

/** A imagem do agente ou, sem ela, o quadro listrado na cor da ficha. O tamanho é de quem o usa. */
@Component({
  selector: "app-retrato",
  template: `@if (imagemUrl(); as url) { <img class="retrato__imagem" [src]="url" alt="" /> }`,
  styleUrl: "./retrato.component.scss",
  host: { "aria-hidden": "true", "[style.--cor-ficha]": "cor()" },
})
export class Retrato {
  readonly imagemUrl = input.required<string | null>();
  readonly cor = input.required<string | null>();
}
