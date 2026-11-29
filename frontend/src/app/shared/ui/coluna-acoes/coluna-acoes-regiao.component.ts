import { Component, computed, input } from '@angular/core';

/** Os três andares da coluna de ações (ui-46). */
export type ColunaAcoesRegiaoTipo = 'ir-para' | 'nesta-tela' | 'ferramentas';

const ROTULO_PADRAO: Record<ColunaAcoesRegiaoTipo, string> = {
  'ir-para': 'Ir para',
  'nesta-tela': 'Nesta tela',
  ferramentas: 'Ferramentas',
};

/**
 * Um andar de `app-coluna-acoes` (ui-46): **Ir para** (os lugares da campanha, iguais em toda
 * tela), **Nesta tela** (o que se faz aqui) e **Ferramentas** (presas ao pé da coluna). A coluna
 * projeta cada andar no lugar dele pelo atributo estático `tipo` — por isso `tipo` precisa ser
 * literal no template (`tipo="ferramentas"`), nunca `[tipo]`.
 *
 * O rótulo do andar é o `.coluna-acoes__categoria` de sempre; `rotulo` troca o texto padrão
 * quando ele carrega informação (ex.: "Prévia · Íris").
 */
@Component({
  selector: 'app-coluna-acoes-regiao',
  template: `<div class="coluna-acoes__categoria">{{ rotuloExibido() }}</div>
    <ng-content />`,
  styleUrl: './coluna-acoes-regiao.component.scss',
  host: {
    role: 'group',
    '[class]': '"coluna-acoes__regiao coluna-acoes__regiao--" + tipo()',
    '[attr.aria-label]': 'rotuloExibido()',
  },
})
export class ColunaAcoesRegiao {
  readonly tipo = input.required<ColunaAcoesRegiaoTipo>();
  readonly rotulo = input<string | null>(null);

  protected readonly rotuloExibido = computed(() => this.rotulo() ?? ROTULO_PADRAO[this.tipo()]);
}
