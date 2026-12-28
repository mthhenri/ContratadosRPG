import { Component, input } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";

export interface AcaoJogo {
  readonly rotulo: string;
  /** De quem é a ação, para o leitor de tela, quando várias linhas têm a mesma. */
  readonly nome?: string;
  readonly fazer: () => void;
}

/** O que dá para fazer agora, cada coisa num botão. Sem nenhuma, não ocupa lugar. */
@Component({
  selector: "app-acoes-jogo",
  imports: [Botao],
  template: `
    @if (acoes().length > 0) {
      <div class="convite" role="group" [attr.aria-label]="rotulo()">
        @for (acao of acoes(); track acao.rotulo) {
          <button
            app-botao
            variante="secundario"
            estilo="contorno"
            tamanho="pequeno"
            type="button"
            [attr.aria-label]="acao.nome ? acao.rotulo + ': ' + acao.nome : null"
            (click)="acao.fazer()"
          >
            {{ acao.rotulo }}
          </button>
        }
      </div>
    }
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class AcoesJogo {
  readonly rotulo = input.required<string>();
  readonly acoes = input.required<readonly AcaoJogo[]>();
}
