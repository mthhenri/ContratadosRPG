import { Component, computed, input } from '@angular/core';

/** `'pequeno'` é a lista densa (sumário, painel estreito). */
export type LinhaTamanho = 'padrao' | 'pequeno';

/**
 * Linha ou cartão de lista que se toca: página do Caderno, resultado de busca, evento, anexo (autorizado
 * pelo autor em 2027-01-01). Veste o `<button>` do consumidor, como `Botao`; no `<span>`, é a mesma linha só
 * de leitura.
 *
 * O primitivo é dono da identidade (fundo, linha, letra, estados); a disposição é do consumidor, pela classe
 * dele no mesmo elemento. O que for `[linhaNota]` sai em letra menor e apagada.
 */
@Component({
  selector: 'button[app-linha], span[app-linha]',
  template: `
    <ng-content />
    <span class="linha__nota"><ng-content select="[linhaNota]" /></span>
  `,
  styleUrl: './linha.component.scss',
  host: {
    '[class]': 'classes()',
    '[attr.aria-current]': 'atual() ? "true" : null',
    '[attr.aria-pressed]': 'marcada() === null ? null : marcada() ? "true" : "false"',
    '[style.--linha-faixa]': 'faixa()',
  },
})
export class Linha {
  /** O item aberto agora, numa lista de navegação (`aria-current`). */
  readonly atual = input(false);

  /** Escolha que liga e desliga (`aria-pressed`). `null`: a linha não é de escolher. */
  readonly marcada = input<boolean | null>(null);

  /** Cor do traço à esquerda, que identifica a categoria do item. */
  readonly faixa = input<string | null>(null);

  /** Provisória, oculta ou bloqueada. Com faixa, só a faixa fica tracejada. */
  readonly tracejada = input(false);

  readonly tamanho = input<LinhaTamanho>('padrao');

  protected readonly classes = computed(() =>
    [
      'linha',
      this.tamanho() === 'pequeno' && 'linha--pequena',
      this.faixa() && 'linha--com-faixa',
      this.tracejada() && 'linha--tracejada',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
