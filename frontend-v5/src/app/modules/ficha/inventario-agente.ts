import { computed, inject, Injectable } from "@angular/core";
import { calcularValorEntrega, calcularVendaIrregular } from "@contratados-rpg/shared/motores/v5/carreira";
import { normalizarPeso, type ContaDto } from "@contratados-rpg/shared/motores/v5/comum";
import { calcularGastoMunicao } from "@contratados-rpg/shared/motores/v5/dano";
import {
  CategoriaItemEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, PatenteEnum, UsoFragmentoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  ARMAS,
  calcularCustoReparoBase,
  calcularPesoItem,
  calcularPrecoItem,
  calcularTrocaModificacoes,
  calcularVendaItem,
  contarUsosItem,
  contarVagas,
  gastarUso,
  ITENS,
  validarItensEmUso,
  type ItemAgenteDto,
  type ModificacoesItemDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import type {
  AgenteItemDto, ItemPersonalizadoDto, MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { FichaAgenteStore } from "./ficha-agente.store";

const PARTE = "escolhas.itens";

/** O que a loja guarda numa linha só, com a quantidade. */
const EMPILHAM: ReadonlySet<CategoriaItemEnum> = new Set([
  CategoriaItemEnum.EXPLOSIVO, CategoriaItemEnum.MUNICAO, CategoriaItemEnum.OPERACIONAL,
  CategoriaItemEnum.MEDICINAL,
]);

/** Como um item entra na ficha. */
export type EntradaItem = "PAGO" | "INICIAL" | "SEM_PAGAR";
/** O que a Fundação devolve do que sai de um item. */
export type DevolucaoItem = "NADA" | "MISSAO" | "QUEDA" | "TUDO";
/** O que o formulário de um item muda. O que ficar `null` sai da ficha. */
export type CamposItem = { readonly [campo in keyof Omit<AgenteItemDto, "id">]?:
  AgenteItemDto[campo] | null };

export function ehItemDoLivro(item: AgenteItemDto): item is AgenteItemDto & ItemAgenteDto {
  return item.item !== undefined;
}

/** O nome do livro ou da mesa, sem o apelido. */
export function nomearItem({ item, personalizado }: AgenteItemDto): string {
  return item ? ITENS[item].nome : personalizado?.nome ?? "";
}

/** Como a ficha chama o item: o apelido, se houver. */
export function chamarItem(item: AgenteItemDto): string {
  return item.apelido ?? nomearItem(item);
}

/** Em mãos ou no corpo. Munição, Explosivo e o que se gasta não se veste. */
export function podeUsarItem(item: AgenteItemDto): boolean {
  return !ehItemDoLivro(item) || (contarUsosItem(item) === null
    && item.item !== ItemEnum.SUCATA_DE_EXPLOSIVOS);
}

/** O que a Fundação devolve, por unidade, do valor que saiu de um item. */
export function calcularDevolucao(retirado: number, devolucao: DevolucaoItem): number {
  if (devolucao === "TUDO") return retirado;
  if (devolucao === "MISSAO") return calcularValorEntrega(retirado);
  return devolucao === "QUEDA" ? calcularVendaItem(retirado) : 0;
}

/**
 * Os itens da ficha aberta: o que se compra, usa, gasta, modifica, conserta e vende. O dinheiro vai
 * sempre junto do item, numa mudança só.
 */
@Injectable()
export class InventarioAgente {
  private readonly store = inject(FichaAgenteStore);

  /** Na criação, o que sai volta inteiro: ainda não saiu nada da base. */
  readonly criando = this.store.criando;
  readonly itens = computed<readonly AgenteItemDto[]>(
    () => this.store.ficha()?.escolhas.itens ?? [],
  );
  readonly doLivro = computed(() => this.itens().filter(ehItemDoLivro));
  readonly dinheiro = computed(() => this.store.ficha()?.estado.dinheiro ?? 0);
  readonly patente = computed(() => this.store.ficha()?.estado.patente ?? PatenteEnum.AGENTE);
  readonly intelecto = computed(() => this.store.agente()?.atributos.INTELECTO ?? 0);
  readonly peso = computed(() => this.store.agente()?.pesoCarregado ?? 0);
  readonly pesoMaximo = computed(() => this.store.agente()?.inventarioMaximo.total ?? 0);
  private readonly paiol = computed(
    () => this.store.agente()?.habilidades.includes(HabilidadeEnum.PAIOL) ?? false,
  );
  private readonly maoPesada = computed(
    () => this.store.ficha()?.escolhas.maestria === MaestriaEnum.MAO_PESADA,
  );
  /** Mãos demais, dois no mesmo lugar e Pochete cheia. */
  readonly avisosDeUso = computed(() => this.conferirUso(this.doLivro()));
  /** O que já veio no equipamento inicial: preço e peso de loja. */
  readonly inicial = computed(() => this.doLivro().filter(({ inicial }) => inicial)
    .reduce(({ custo, peso }, { item, quantidade }) => ({
      custo: custo + ITENS[item].custo * quantidade,
      peso: normalizarPeso(peso + ITENS[item].peso * quantidade),
    }), { custo: 0, peso: 0 }));

  /** Peso de uma unidade. O item da mesa pesa o que o texto dele diz. */
  /** O Equipamento de Descanso, inteiro, soma no descanso do dono. */
  temEquipamentoDescanso(): boolean {
    return this.doLivro().some(({ item, quebrado }) =>
      item === ItemEnum.EQUIPAMENTO_DE_DESCANSO && !quebrado);
  }

  pesar(item: AgenteItemDto): ContaDto {
    if (ehItemDoLivro(item)) {
      return calcularPesoItem({ item, itens: this.doLivro(), paiol: this.paiol() });
    }
    const { nome, peso } = item.personalizado!;
    return { total: peso, parcelas: [{ origem: nome, valor: peso }] };
  }

  /** Preço de uma unidade, com as modificações. */
  calcularPreco(item: AgenteItemDto): ContaDto {
    if (ehItemDoLivro(item)) return calcularPrecoItem(item);
    const { nome, custo } = item.personalizado!;
    return { total: custo, parcelas: [{ origem: nome, valor: custo }] };
  }

  /** Quanto a Fundação paga por uma unidade. */
  calcularVenda(item: AgenteItemDto): number {
    const { total } = this.calcularPreco(item);
    if (this.criando) return total;
    return item.irregular ? calcularVendaIrregular(total) : calcularVendaItem(total);
  }

  /** Conserto da linha inteira, no Arsenal. */
  calcularConserto(item: AgenteItemDto): number {
    return calcularCustoReparoBase(normalizarPeso(this.pesar(item).total * item.quantidade));
  }

  /** As armas da ficha que usam esta munição. */
  listarArmas(municao: ItemEnum): readonly (AgenteItemDto & ItemAgenteDto)[] {
    return this.doLivro().filter(({ item }) => ARMAS[item]?.municao === municao);
  }

  /** Põe um item da loja. Vestível entra em uso se couber; munição entra na arma que está sem. */
  adicionar(item: ItemEnum, entrada: EntradaItem): void {
    const inicial = entrada === "INICIAL";
    const pago = entrada === "PAGO" ? ITENS[item].custo : 0;
    const igual = EMPILHAM.has(ITENS[item].categoria) && this.doLivro().find((atual) =>
      atual.item === item && Boolean(atual.inicial) === inicial && !atual.emUso
      && !atual.quebrado && !atual.irregular && !atual.heranca && !atual.montado
      && !atual.apelido && contarVagas(atual.modificacoes) === 0);
    if (igual) {
      this.mudarComDinheiro(-pago, {
        tipo: "ALTERAR", parte: PARTE, id: igual.id, campos: { quantidade: igual.quantidade + 1 },
      });
      return;
    }
    const arma = this.listarArmas(item).find(({ id }) =>
      !this.itens().some(({ armaId }) => armaId === id));
    const novo = {
      id: crypto.randomUUID(), item, quantidade: 1, modificacoes: {}, emUso: false,
      ...(inicial && { inicial }), ...(arma && { armaId: arma.id }),
    };
    const elemento: AgenteItemDto = { ...novo, emUso: this.cabeEmUso(novo) };
    this.mudarComDinheiro(-pago, { tipo: "POR", parte: PARTE, elemento });
  }

  /** Põe um item inventado na mesa ou troca o que já existe. */
  salvarPersonalizado(
    id: string | null, personalizado: ItemPersonalizadoDto,
    campos: { readonly quantidade: number; readonly quebrado: boolean | null },
  ): void {
    if (id !== null) {
      this.store.mudar({
        tipo: "ALTERAR", parte: PARTE, id, campos: { ...campos, personalizado },
      });
      return;
    }
    const elemento: AgenteItemDto = {
      id: crypto.randomUUID(), personalizado, quantidade: campos.quantidade, modificacoes: {},
      emUso: false,
    };
    this.store.mudar({ tipo: "POR", parte: PARTE, elemento });
  }

  alternarUso({ id, emUso }: AgenteItemDto): void {
    this.store.mudar({ tipo: "ALTERAR", parte: PARTE, id, campos: { emUso: !emUso } });
  }

  gastar(item: AgenteItemDto & ItemAgenteDto): void {
    const mudancas = this.listarMudancasGastar(item);
    if (mudancas.length > 0) this.store.mudar(...mudancas);
  }

  /** Uma unidade, uma cena de munição ou um uso. No fim da última, o item sai. */
  listarMudancasGastar(
    item: AgenteItemDto & ItemAgenteDto, campos: CamposItem = {},
  ): readonly MudancaDto[] {
    const usos = contarUsosItem(item);
    if (usos === null) return [];
    const arma = this.doLivro().find(({ id }) => id === item.armaId);
    const { quantidade, gastos } = gastarUso({
      quantidade: item.quantidade, gastos: item.gastos ?? 0, usos,
      gasto: arma ? calcularGastoMunicao(arma) : 1,
    });
    return this.ficarCom(item, quantidade, { ...campos, gastos: gastos || null });
  }

  /** Muda o que o formulário mudou. A arma só usa uma munição: a outra sai dela. */
  alterar(id: string, campos: CamposItem): void {
    if (Object.keys(campos).length === 0) return;
    this.store.mudar(
      { tipo: "ALTERAR", parte: PARTE, id, campos },
      ...(campos.armaId ? this.soltarDaArma(campos.armaId, id) : []),
    );
  }

  /** Muda uma unidade só: numa linha com mais de uma, ela sai para uma linha própria. */
  listarMudancasUma(item: AgenteItemDto, campos: Partial<AgenteItemDto>): readonly MudancaDto[] {
    if (item.quantidade <= 1) {
      return [{ tipo: "ALTERAR", parte: PARTE, id: item.id, campos: { ...campos } }];
    }
    const elemento: AgenteItemDto = {
      ...item, ...campos, id: crypto.randomUUID(), quantidade: 1, emUso: false,
      armaId: undefined, gastos: undefined, naPochete: undefined,
    };
    return [
      ...this.ficarCom(item, item.quantidade - 1), { tipo: "POR", parte: PARTE, elemento },
    ];
  }

  /** Tira uma unidade da linha, para modificar ou usar só ela. */
  separar(item: AgenteItemDto): void {
    this.store.mudar(...this.listarMudancasUma(item, {}));
  }

  /** Troca as modificações da linha inteira e acerta o dinheiro do que entrou e do que saiu. */
  modificar(
    item: AgenteItemDto & ItemAgenteDto, modificacoes: ModificacoesItemDto,
    { pagar, devolucao }: { readonly pagar: boolean; readonly devolucao: DevolucaoItem },
  ): void {
    const { custo, retirado } = calcularTrocaModificacoes({ item, modificacoes });
    const porUnidade = calcularDevolucao(retirado, devolucao) - (pagar ? custo.total : 0);
    this.mudarComDinheiro(porUnidade * item.quantidade, {
      tipo: "ALTERAR", parte: PARTE, id: item.id, campos: { modificacoes },
    });
  }

  /** Fim da missão: fica com o que passa da Patente e perde 1 de Prestígio. */
  ficarAcimaDaPatente({ id }: AgenteItemDto): void {
    this.store.mudar(
      { tipo: "ALTERAR", parte: PARTE, id, campos: { irregular: true } },
      { tipo: "SOMAR", parte: "estado.prestigio", diferenca: -1 },
    );
  }

  consertar(item: AgenteItemDto, pagar: boolean): void {
    this.mudarComDinheiro(pagar ? -this.calcularConserto(item) : 0, {
      tipo: "ALTERAR", parte: PARTE, id: item.id, campos: { quebrado: null },
    });
  }

  vender(item: AgenteItemDto, quantidade: number): void {
    this.mudarComDinheiro(
      this.calcularVenda(item) * quantidade,
      ...this.ficarCom(item, item.quantidade - quantidade),
    );
  }

  /** O que sai da ficha junto com a linha inteira de um item. */
  listarMudancasTirar(item: AgenteItemDto): readonly MudancaDto[] {
    return this.ficarCom(item, 0);
  }

  tirar(item: AgenteItemDto, quantidade: number): void {
    this.store.mudar(...this.ficarCom(item, item.quantidade - quantidade));
  }

  /** Só entra em uso o que tem lugar: nas mãos ou no corpo, sem aviso novo. */
  cabeEmUso(item: ItemAgenteDto): boolean {
    if (ITENS[item.item].porte === null || !podeUsarItem(item)) return false;
    const comEle = this.conferirUso([...this.doLivro(), { ...item, emUso: true }]);
    return comEle.length <= this.avisosDeUso().length;
  }

  private conferirUso(itens: readonly ItemAgenteDto[]): readonly string[] {
    return validarItensEmUso({ itens, paiol: this.paiol(), maoPesada: this.maoPesada() });
  }

  /** Deixa a linha com esta quantidade. Sem nenhuma, ela sai, e a munição se solta da arma. */
  private ficarCom(
    { id, naPochete }: AgenteItemDto, quantidade: number, campos: CamposItem = {},
  ): readonly MudancaDto[] {
    if (quantidade <= 0) {
      return [
        { tipo: "TIRAR", parte: PARTE, id }, ...this.soltarDaArma(id), ...this.soltarFragmentos(id),
      ];
    }
    return [{
      tipo: "ALTERAR", parte: PARTE, id,
      campos: {
        quantidade, ...campos,
        ...(naPochete !== undefined && naPochete > quantidade && { naPochete: quantidade }),
      },
    }];
  }

  private soltarDaArma(arma: string, menos?: string): readonly MudancaDto[] {
    return this.itens().filter(({ armaId, id }) => armaId === arma && id !== menos)
      .map(({ id }) => ({ tipo: "ALTERAR", parte: PARTE, id, campos: { armaId: null } }));
  }

  /** O fragmento de um item que sai fica solto. O Forjado é o próprio item, e sai com ele. */
  private soltarFragmentos(item: string): readonly MudancaDto[] {
    const parte = "escolhas.fragmentos";
    return (this.store.ficha()?.escolhas.fragmentos ?? []).filter(({ itemId }) => itemId === item)
      .map(({ id, uso }) => (uso === UsoFragmentoEnum.FORJADO
        ? { tipo: "TIRAR", parte, id }
        : {
          tipo: "ALTERAR", parte, id, campos: { uso: UsoFragmentoEnum.SOLTO, itemId: null },
        }));
  }

  private mudarComDinheiro(diferenca: number, ...mudancas: readonly MudancaDto[]): void {
    this.store.mudar(...mudancas, ...(diferenca === 0 ? [] : [
      { tipo: "SOMAR", parte: "estado.dinheiro", diferenca } as const,
    ]));
  }
}
