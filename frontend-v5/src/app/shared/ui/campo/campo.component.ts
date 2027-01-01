import { Component, ViewEncapsulation, input } from '@angular/core';

import { Icone, type IconeNome } from '../../icone/icone.component';

/**
 * Degraus do campo. O rótulo tem 15px em caixa normal em todos (`VISUAL.md`); o `compacto`
 * muda só o respiro, para as grades densas de ficha e criatura.
 */
export type CampoTamanho = 'compacto' | 'padrao' | 'amplo';

/**
 * Primitivo de campo de formulário (ui-01 · `P-034`): rótulo, dica e mensagem de erro em volta
 * do controle, que continua sendo do consumidor e entra por `<ng-content>`.
 *
 * É um invólucro, **não** um `ControlValueAccessor`: o consumidor segue escrevendo o
 * `<input formControlName="…">` nativo, o que preserva a proibição de `ngModel`
 * (`CONVENTIONS.md` → Frontend) e serve tanto os formulários reativos quanto os campos presos a
 * Signals, sem duas APIs.
 *
 * O controle projetado é filho direto do `<label>` — a regra global de asterisco obrigatório
 * (`label:has(> input:required)`, em `styles/tema/_base.scss`) depende disso, e o
 * `campo.component.spec` trava esse contrato.
 *
 * `[erro]` recebe a mensagem **já filtrada** pelo consumidor. Não há `[control]` com portão
 * `touched && invalid`: a auditoria mostrou que os erros reais são por chave (`minlength`) ou do
 * formulário inteiro (`senhasDivergentes`), e o portão genérico mudaria o comportamento.
 */
@Component({
  selector: 'app-campo',
  imports: [Icone],
  templateUrl: './campo.component.html',
  styleUrl: './campo.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class Campo {
  /** Texto do rótulo, renderizado em `campo__rotulo`. */
  readonly rotulo = input.required<string>();

  /** Escala do rótulo e do respiro entre rótulo e controle. */
  readonly tamanho = input<CampoTamanho>('padrao');

  /** Auxílio permanente abaixo do controle. Vazio esconde o elemento. */
  readonly dica = input('');

  /** Mensagem de erro já decidida pelo consumidor. Vazia esconde o elemento. */
  readonly erro = input('');

  /**
   * Ícone decorativo à esquerda, **dentro** do controle (m9-05 — o campo de busca). O ícone é
   * irmão do controle no `<label>`, e uma grade põe os dois na mesma célula: o controle continua
   * filho direto do `<label>` e ganha o recuo à esquerda. Sem ícone, nada muda.
   */
  readonly icone = input<IconeNome>();

  /**
   * Tira o rótulo da tela e o mantém para o leitor de tela: busca e título que se edita no lugar,
   * onde o próprio controle já diz o que é. O resto dos campos mostra o rótulo.
   */
  readonly rotuloOculto = input(false);
}

/** Mantém os formulários legados em um `<label>` usando a mesma receita do `app-campo`. */
@Component({
  selector: 'label[app-campo]',
  template: '<ng-content />',
  styleUrl: './campo.component.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'campo' },
})
export class CampoRotulado {}
