import { Component, computed, effect, inject, input, output, signal, untracked } from "@angular/core";
import { normalizarPeso } from "@contratados-rpg/shared/motores/v5/comum";
import { ItemEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularPesoItem,
  EQUIPAMENTO_INICIAL,
  ITENS,
  NOME_CATEGORIA_ITEM,
  type ItemAgenteDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import { TEXTOS_ITENS } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { formatarDinheiro, formatarNumero } from "../../formatar-numero";
import { InventarioAgente, type EntradaItem } from "../../inventario-agente";
import { normalizar } from "../../normalizar-texto";
import { DadosItem } from "../dados-item/dados-item.component";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const TODAS = "TODAS";
/** O código de um item da loja que ainda não está na ficha. */
const DA_LOJA = "loja";

/** Todos os itens do livro, com o que cada um faz nas mãos deste agente. Avisa e deixa comprar. */
@Component({
  selector: "app-loja",
  imports: [Botao, Campo, DadosItem, Escolha, EstadoVazio, ItemLista, Modal, TextoRegra],
  templateUrl: "./loja.component.html",
  styleUrl: "./loja.component.scss",
})
export class Loja {
  private readonly inventario = inject(InventarioAgente);

  readonly aberto = input.required<boolean>();
  /** Como os itens entram, até a pessoa trocar. */
  readonly entradaPadrao = input<EntradaItem>("PAGO");
  readonly fechou = output<void>();

  protected readonly busca = signal("");
  protected readonly categoria = signal(TODAS);
  protected readonly entrada = signal<EntradaItem>("PAGO");

  protected readonly CATEGORIAS = [
    { valor: TODAS, rotulo: "Todas" },
    ...Object.entries(NOME_CATEGORIA_ITEM).map(([valor, rotulo]) => ({ valor, rotulo })),
  ];
  protected readonly ENTRADAS: readonly { valor: EntradaItem; rotulo: string }[] = [
    { valor: "PAGO", rotulo: "Pagar com o dinheiro" },
    { valor: "INICIAL", rotulo: "Equipamento inicial" },
    { valor: "SEM_PAGAR", rotulo: "Sem pagar" },
  ];

  private readonly quantidades = computed(() => {
    const total = new Map<ItemEnum, number>();
    for (const { item, quantidade } of this.inventario.doLivro()) {
      total.set(item, (total.get(item) ?? 0) + quantidade);
    }
    return total;
  });

  protected readonly situacao = computed(() => {
    const { dinheiro, inicial, peso, pesoMaximo } = this.inventario;
    if (this.entrada() === "INICIAL") {
      const { custo, peso: pesoInicial } = inicial();
      return `Já escolhidos: ${formatarDinheiro(custo)} de `
        + `${formatarNumero(EQUIPAMENTO_INICIAL.custo)} e ${formatarNumero(pesoInicial)} de `
        + `${EQUIPAMENTO_INICIAL.peso} de peso. O que sobrar se perde.`;
    }
    const carregado = `Peso: ${formatarNumero(peso())} de ${formatarNumero(pesoMaximo())}.`;
    return this.entrada() === "PAGO"
      ? `Você tem ${formatarDinheiro(dinheiro())}. ${carregado}` : carregado;
  });

  protected readonly linhas = computed(() => {
    if (!this.aberto()) return [];
    const busca = normalizar(this.busca());
    const categoria = this.categoria();
    return Object.values(ItemEnum).filter((codigo) => {
      const { categoria: doItem, nome } = ITENS[codigo];
      if (categoria !== TODAS && doItem !== categoria) return false;
      return normalizar(`${nome} ${NOME_CATEGORIA_ITEM[doItem]} ${TEXTOS_ITENS[codigo] ?? ""}`)
        .includes(busca);
    }).map((codigo) => {
      const { categoria: doItem, custo, nome } = ITENS[codigo];
      const item: ItemAgenteDto = {
        id: DA_LOJA, item: codigo, quantidade: 1, modificacoes: {}, emUso: false,
      };
      const naFicha = this.quantidades().get(codigo);
      const avisos = this.avisar(item);
      return {
        codigo, nome, item, avisos,
        etiqueta: NOME_CATEGORIA_ITEM[doItem],
        preco: formatarDinheiro(custo),
        texto: TEXTOS_ITENS[codigo] ?? "",
        naFicha: naFicha ? `Na ficha: ${naFicha}` : "",
      };
    });
  });

  constructor() {
    effect(() => {
      if (!this.aberto()) return;
      untracked(() => {
        this.busca.set("");
        this.categoria.set(TODAS);
        this.entrada.set(this.entradaPadrao());
      });
    });
  }

  protected lerBusca(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
  }

  protected adicionar(item: ItemEnum): void {
    this.inventario.adicionar(item, this.entrada());
  }

  protected escolherEntrada(entrada: string): void {
    this.entrada.set(entrada as EntradaItem);
  }

  private avisar(item: ItemAgenteDto): string {
    const { dinheiro, inicial, peso, pesoMaximo } = this.inventario;
    const { custo, peso: pesoLoja } = ITENS[item.item];
    if (this.entrada() === "INICIAL") {
      const passa = custo + inicial().custo > EQUIPAMENTO_INICIAL.custo
        || normalizarPeso(pesoLoja + inicial().peso) > EQUIPAMENTO_INICIAL.peso;
      return passa ? "Passa do equipamento inicial." : "";
    }
    const falta = this.entrada() === "PAGO" ? custo - dinheiro() : 0;
    const total = peso() + calcularPesoItem({ item, itens: [] }).total;
    return [
      falta > 0 && `Faltam ${formatarDinheiro(falta)}.`,
      normalizarPeso(total) > pesoMaximo() && "Passa do peso.",
    ].filter(Boolean).join(" ");
  }
}
