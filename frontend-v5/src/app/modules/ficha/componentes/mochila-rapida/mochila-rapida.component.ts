import { Component, computed, inject, output } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { formatarNumero } from "../../formatar-numero";
import { InventarioAgente, nomearItem } from "../../inventario-agente";

/** O que o agente carrega, de relance. Mudar é na aba Mochila. */
@Component({
  selector: "app-mochila-rapida",
  imports: [Botao, Cartao],
  template: `
    <app-cartao titulo="Mochila">
      <span cartaoFim class="mochila__peso">{{ peso() }} de {{ cabe() }}</span>
      <button
        cartaoFim
        app-botao
        variante="secundario"
        estilo="texto"
        tamanho="pequeno"
        type="button"
        (click)="abrir.emit()"
      >
        Abrir
      </button>
      <ul class="mochila__lista">
        @for (item of itens(); track item.id) {
          <li class="mochila__item">{{ item.nome }}</li>
        } @empty {
          <li class="mochila__item mochila__item--vazia">Mochila vazia.</li>
        }
      </ul>
    </app-cartao>
  `,
  styles: `
    .mochila__peso {
      font: 14px var(--font-sans);
      color: var(--text-mute);
    }

    .mochila__lista {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .mochila__item {
      padding: 6px 0;
      font: 500 15px/1.3 var(--font-sans);
      color: var(--text);

      & + & {
        border-top: 1px solid var(--border);
      }

      &--vazia {
        font-weight: 400;
        color: var(--text-mute);
      }
    }

    @media (max-width: 560px) {
      button[app-botao] {
        min-height: 44px;
      }
    }
  `,
})
export class MochilaRapida {
  private readonly inventario = inject(InventarioAgente);
  readonly abrir = output<void>();

  protected readonly peso = computed(() => formatarNumero(this.inventario.peso()));
  protected readonly cabe = this.inventario.pesoMaximo;
  protected readonly itens = computed(() => this.inventario.itens().map((item) => {
    const nome = item.apelido ?? nomearItem(item);
    const quantidade = "quantidade" in item ? Number(item.quantidade) : 1;
    return { id: item.id, nome: quantidade > 1 ? `${nome}, ${quantidade} unidades` : nome };
  }));
}
