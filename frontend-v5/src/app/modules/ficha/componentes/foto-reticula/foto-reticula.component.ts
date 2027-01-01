import { booleanAttribute, Component, effect, input, signal } from "@angular/core";

import { Retrato } from "../retrato/retrato.component";
import { gerarReticula } from "./reticula";

/**
 * A foto do topo da ficha, impressa em pontos na cor da ficha. Sem foto, o quadro listrado; se a
 * imagem não deixar ler os pixels, ela aparece como é. Passar o mouse mostra a foto original.
 */
@Component({
  selector: "app-foto-reticula",
  imports: [Retrato],
  template: `
    @if (imagemUrl(); as url) {
      <span
        class="reticula"
        [class.reticula--pronta]="mascara()"
        [class.reticula--vazada]="semFundo()"
      >
        @if (mascara(); as mascara) {
          <span class="reticula__pontos" [style.--mascara]="'url(' + mascara + ')'"></span>
        }
        <img class="reticula__foto" [src]="url" alt="" />
      </span>
    } @else {
      <app-retrato class="reticula__vazia" [imagemUrl]="null" [cor]="cor()" />
    }
  `,
  styleUrl: "./foto-reticula.component.scss",
  host: { "aria-hidden": "true", "[style.--cor-ficha]": "cor()" },
})
export class FotoReticula {
  readonly imagemUrl = input.required<string | null>();
  readonly cor = input.required<string | null>();
  /** Sem o fundo atrás dos pontos: a foto assenta direto no quadro que a segura. */
  readonly semFundo = input(false, { transform: booleanAttribute });

  protected readonly mascara = signal("");

  constructor() {
    effect(() => {
      const url = this.imagemUrl();
      this.mascara.set("");
      if (!url) return;
      gerarReticula(url).then(
        (mascara) => {
          if (this.imagemUrl() === url) this.mascara.set(mascara);
        },
        () => undefined,
      );
    });
  }
}
