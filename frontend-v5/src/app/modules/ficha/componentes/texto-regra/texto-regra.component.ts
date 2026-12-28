import { Component, input, signal } from "@angular/core";

import { ClampTruncado } from "../../../../shared/clamp-truncado/clamp-truncado.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";

/** O texto de uma regra, do livro ou da mesa. Recolhe depois de três linhas. */
@Component({
  selector: "app-texto-regra",
  imports: [Botao, ClampTruncado],
  template: `
    <!-- O corte é medido uma vez: outro texto pede outro parágrafo. -->
    @for (texto of [texto()]; track texto) {
      <p
        class="texto"
        appClampTruncado
        #medida="appClampTruncado"
        [class.texto--recolhido]="!aberto()"
      >{{ texto }}</p>
      @if (medida.truncado()) {
        <button
          app-botao
          estilo="link"
          tamanho="pequeno"
          type="button"
          [attr.aria-expanded]="aberto()"
          [attr.aria-label]="(aberto() ? 'Recolher ' : 'Ver tudo de ') + nome()"
          (click)="aberto.set(!aberto())"
        >{{ aberto() ? "Recolher" : "Ver tudo" }}</button>
      }
    }
  `,
  styleUrl: "./texto-regra.component.scss",
})
export class TextoRegra {
  readonly texto = input.required<string>();
  /** De quem é o texto, para o leitor de tela. */
  readonly nome = input.required<string>();

  protected readonly aberto = signal(false);
}
