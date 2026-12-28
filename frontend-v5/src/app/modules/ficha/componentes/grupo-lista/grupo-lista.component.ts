import { Component, input } from "@angular/core";

/** Um grupo de `app-item-lista` dentro de um cartão, com o nome e a quantidade em cima. */
@Component({
  selector: "app-grupo-lista",
  template: `
    <header class="grupo__cabecalho">
      <h3 class="grupo__titulo">{{ titulo() }}</h3>
      @if (contagem()) {
        <span class="grupo__contagem">{{ contagem() }}</span>
      }
      <span class="grupo__regua"></span>
      <ng-content select="[grupoAcao]" />
    </header>
    <ng-content select="app-aviso-ficha" />
    <ul class="grupo__lista"><ng-content select="li" /></ul>
    <ng-content />
  `,
  styleUrl: "./grupo-lista.component.scss",
  host: { "[class]": "'grupo--' + marca()" },
})
export class GrupoLista {
  readonly titulo = input.required<string>();
  readonly contagem = input("");
  readonly marca = input<"neutra" | "aviso" | "positiva" | "energia" | "acento">("neutra");
}
