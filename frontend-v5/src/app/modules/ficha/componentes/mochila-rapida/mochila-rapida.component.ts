import { Component, computed, inject, signal } from "@angular/core";
import { normalizarPeso } from "@contratados-rpg/shared/motores/v5/comum";
import {
  listarModificacoes, NOME_MODIFICACAO,
} from "@contratados-rpg/shared/motores/v5/equipamento";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarNumero } from "../../formatar-numero";
import { InventarioAgente, nomearItem } from "../../inventario-agente";
import { criarRascunhoItem, ItemMesa, type RascunhoItem } from "../item-mesa/item-mesa.component";
import { Loja } from "../loja/loja.component";

/** O que o agente carrega, de relance, e o que entra nela. O resto é na aba Equipamento. */
@Component({
  selector: "app-mochila-rapida",
  imports: [Botao, Cartao, ItemMesa, Loja],
  template: `
    <app-cartao titulo="Inventário">
      <span cartaoFim class="mochila__peso">{{ peso() }} de {{ cabe() }}</span>
      @if (podeEditar()) {
        <button
          cartaoFim
          app-botao
          variante="secundario"
          estilo="texto"
          tamanho="pequeno"
          type="button"
          (click)="rascunho.set(criarRascunhoItem())"
        >
          Adicionar
        </button>
      }
      @if (podeEditar() && !criando) {
        <button
          cartaoFim
          app-botao
          variante="secundario"
          estilo="texto"
          tamanho="pequeno"
          type="button"
          (click)="lojaAberta.set(true)"
        >
          Loja
        </button>
      }
      <ul class="mochila__lista cartao__rolagem">
        @for (item of itens(); track item.id) {
          <li class="mochila__item">
            <span class="mochila__nome">
              {{ item.nome }}
              @if (item.modificacoes) {
                <small>{{ item.modificacoes }}</small>
              }
            </span>
            <span class="mochila__carga" [attr.aria-label]="'pesa ' + item.peso">
              {{ item.peso }}
            </span>
          </li>
        } @empty {
          <li class="mochila__item mochila__item--vazia">Inventário vazio.</li>
        }
      </ul>
    </app-cartao>
    @if (podeEditar()) {
      <app-loja [aberto]="lojaAberta()" (fechou)="lojaAberta.set(false)" />
      <app-item-mesa [inicial]="rascunho()" (fechou)="rascunho.set(null)" />
    }
  `,
  styles: `
    .mochila__peso {
      font: 14px var(--font-sans);
      white-space: nowrap;
      color: var(--text-mute);
    }

    .mochila__lista {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .mochila__item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-8);
      min-height: 40px;
      padding: 2px 0;
      font: 500 15px/1.2 var(--font-sans);
      color: var(--text);

      & + & {
        border-top: 1px solid var(--border);
      }

      &--vazia {
        font-weight: 400;
        color: var(--text-mute);
      }
    }

    .mochila__nome {
      flex: 1;
      min-width: 0;

      small {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font: 400 14px/1.2 var(--font-sans);
        color: var(--text-mute);
      }
    }

    .mochila__carga {
      flex: none;
      font: 400 14px var(--font-sans);
      font-variant-numeric: tabular-nums;
      color: var(--text-mute);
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
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly criando = this.store.criando;
  protected readonly lojaAberta = signal(false);
  protected readonly rascunho = signal<RascunhoItem | null>(null);
  protected readonly criarRascunhoItem = criarRascunhoItem;

  protected readonly peso = computed(() => formatarNumero(this.inventario.peso()));
  protected readonly cabe = this.inventario.pesoMaximo;
  protected readonly itens = computed(() => this.inventario.itens().map((item) => {
    const nome = item.apelido ?? nomearItem(item);
    const quantidade = "quantidade" in item ? Number(item.quantidade) : 1;
    return {
      id: item.id,
      nome: quantidade > 1 ? `${nome}, ${quantidade} unidades` : nome,
      modificacoes: listarModificacoes(item.modificacoes)
        .map(([codigo, quantos]) =>
          quantos > 1 ? `${NOME_MODIFICACAO[codigo]} ×${quantos}` : NOME_MODIFICACAO[codigo])
        .join(", "),
      peso: formatarNumero(normalizarPeso(this.inventario.pesar(item).total * quantidade)),
    };
  }));
}
