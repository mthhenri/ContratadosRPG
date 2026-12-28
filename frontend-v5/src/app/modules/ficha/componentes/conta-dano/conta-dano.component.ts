import { Component, computed, input } from "@angular/core";
import type { ContaDto } from "@contratados-rpg/shared/motores/v5/comum";

import { formatarComSinal, formatarNumero } from "../../formatar-numero";

/** A conta de um dano à vista, linha por linha. Sem nada que desconte, não ocupa lugar. */
@Component({
  selector: "app-conta-dano",
  template: `
    @if (linhas().length > 1) {
      <ul class="conta-dano" aria-label="Conta do dano">
        @for (linha of linhas(); track $index) {
          <li class="conta-dano__linha">
            <span class="conta-dano__origem">
              {{ linha.origem }}
              @if (linha.detalhe) {
                <span class="conta-dano__detalhe">{{ linha.detalhe }}</span>
              }
            </span>
            <span class="conta-dano__valor">{{ linha.texto }}</span>
          </li>
        }
        <li class="conta-dano__linha conta-dano__linha--total">
          <span class="conta-dano__origem">Passa</span>
          <span class="conta-dano__valor">{{ total() }}</span>
        </li>
      </ul>
    }
  `,
  styleUrl: "./conta-dano.component.scss",
})
export class ContaDano {
  readonly conta = input.required<ContaDto>();

  protected readonly linhas = computed(() => this.conta().parcelas.map((parcela, indice) => ({
    ...parcela,
    texto: indice === 0 ? formatarNumero(parcela.valor) : formatarComSinal(parcela.valor),
  })));
  protected readonly total = computed(() => formatarNumero(this.conta().total));
}
