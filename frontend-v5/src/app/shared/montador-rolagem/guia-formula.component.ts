import { Component, input, output } from "@angular/core";

import { Modal } from "../ui/modal/modal.component";

const EXEMPLOS: readonly (readonly [formula: string, explicacao: string])[] = [
  ["2d6 + FOR*2", "Dados, atributos, Nível (NIV) e contas."],
  ["{LUT+1}d20 + 2", "Teste de Luta com um dado a mais: entre chaves, vale um D20."],
  ["{LUT}d20cm2", "Teste com margem de crítico 2."],
  ["DESd6", "Tantos D6 quanto a Destreza."],
  ["4d6kh3", "Ficam os 3 maiores; com kl, os menores."],
  ["1d6!", "No máximo, rola mais um."],
  ["2d8 [Corte] + 1d6", "O tipo de dano vale para o que vem antes dele."],
  ["(1d6+2)#3", "A fórmula inteira, 3 vezes."],
];

/** Como se escreve uma fórmula de rolagem, em exemplos. */
@Component({
  selector: "app-guia-formula",
  imports: [Modal],
  template: `
    <app-modal
      largura="min(92vw, 480px)"
      posicao="inferior"
      titulo="Como escrever"
      [aberto]="aberto()"
      (fechou)="fechou.emit()"
    >
      <dl class="guia">
        @for (exemplo of EXEMPLOS; track exemplo[0]) {
          <div>
            <dt>{{ exemplo[0] }}</dt>
            <dd>{{ exemplo[1] }}</dd>
          </div>
        }
      </dl>
    </app-modal>
  `,
  styles: `
    .guia {
      display: flex;
      flex-direction: column;
      gap: var(--space-12);
      margin: 0;

      dt {
        font: 600 15px var(--font-mono);
      }

      dd {
        margin: 0;
        font: 13px/1.45 var(--font-sans);
        color: var(--text-dim);
      }
    }
  `,
})
export class GuiaFormula {
  protected readonly EXEMPLOS = EXEMPLOS;
  readonly aberto = input.required<boolean>();
  readonly fechou = output<void>();
}
