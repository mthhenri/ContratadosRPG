import { Component, computed, input } from '@angular/core';

/**
 * `cartao` é a opção à vista numa grade (cor do tema); `etiqueta`, a escolha atual, que abre as outras;
 * `item`, uma das opções dentro do menu.
 */
export type OpcaoFormato = 'cartao' | 'etiqueta' | 'item';

/** Cor que identifica a opção. No `item`, `primario` é o item sem cor. */
export type OpcaoTom = 'primario' | 'neutro' | 'energia';

/**
 * Botão de escolher uma opção (autorizado pelo autor em 2027-01-01). Veste o `<button>` do consumidor, como
 * `Botao`. O primitivo é dono da identidade (fundo, linha, letra, marcada, desabilitada, altura de toque); a
 * disposição e o que vai dentro são do consumidor.
 */
@Component({
  selector: 'button[app-opcao]',
  template: '<ng-content />',
  styleUrl: './opcao.component.scss',
  host: {
    '[class]': 'classes()',
    '[attr.aria-pressed]': 'marcada() === null ? null : marcada() ? "true" : "false"',
  },
})
export class Opcao {
  readonly formato = input<OpcaoFormato>('cartao');

  readonly tom = input<OpcaoTom | null>(null);

  /** A opção em vigor (`aria-pressed`). `null`: a lista não mostra qual está marcada. */
  readonly marcada = input<boolean | null>(null);

  /** Opção que o usuário criou, no meio das que já vêm prontas. */
  readonly tracejada = input(false);

  protected readonly classes = computed(() =>
    [
      'opcao',
      `opcao--${this.formato()}`,
      this.tom() && `opcao--${this.tom()}`,
      this.tracejada() && 'opcao--tracejada',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
