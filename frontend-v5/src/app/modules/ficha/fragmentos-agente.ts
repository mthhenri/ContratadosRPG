import { computed, inject, Injectable } from "@angular/core";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  HabilidadeEnum, ItemEnum, MoldeDomEnum, UsoFragmentoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { ItemAgenteDto } from "@contratados-rpg/shared/motores/v5/equipamento";
import {
  calcularNumerosFragmento, type NumerosFragmentoDto,
} from "@contratados-rpg/shared/motores/v5/ficha";
import {
  contarEncaixes,
  MERCADO_FRAGMENTO,
  NOME_MOLDE_DOM,
  nomearModulo,
  podeCarregarFragmento,
  type DomDto,
} from "@contratados-rpg/shared/motores/v5/fragmentos";
import {
  descansar,
  type AgenteFragmentoDto,
  type AgenteItemDto,
  type FormaFragmentoDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { FichaAgenteStore } from "./ficha-agente.store";
import { InventarioAgente, podeUsarItem } from "./inventario-agente";
import { escreverTipoDano } from "./tipos-dano";

const PARTE = "escolhas.fragmentos";
const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;

/** Como um fragmento entra na ficha. */
export type EntradaFragmento = "SEM_PAGAR" | "COMPRADO";
/** O que se escreve de um fragmento novo. Onde ele está vem depois. */
export type FragmentoNovo = Omit<AgenteFragmentoDto, "id" | "uso" | "itemId" | "forma"> & {
  readonly forma: FormaFragmentoDto;
};
type CamposFragmento = { readonly [campo in keyof Omit<AgenteFragmentoDto, "id">]?:
  AgenteFragmentoDto[campo] | null };

export const NOME_FORMA: Readonly<Record<FormaFragmentoDto, string>> = {
  [NA_CARNE]: "Na carne", [ACOPLADO]: "Acoplado", [FORJADO]: "Forjado",
};

/** O nome escrito ou, sem ele, o Módulo. */
export function nomearFragmento(
  { modulo, nome }: Pick<AgenteFragmentoDto, "modulo" | "nome">,
): string {
  return nome || `Fragmento de ${nomearModulo(modulo)}`;
}

/** "Proteção (Defesa)": o molde e a opção escolhida na extração. */
export function nomearDom(dom: DomDto): string {
  const nome = NOME_MOLDE_DOM[dom.molde];
  switch (dom.molde) {
    case MoldeDomEnum.DANO: return `${nome} (${escreverTipoDano(dom.tipo)})`;
    case MoldeDomEnum.TESTE: return `${nome} (${NOME_ATRIBUTO[dom.atributo]})`;
    case MoldeDomEnum.PROTECAO:
      return `${nome} (${{ RD: "RD", DEFESA: "Defesa", MENTAL: "Mental" }[dom.opcao]})`;
    case MoldeDomEnum.SUSTENTO:
      return `${nome} (${{ VIDA: "Vida", ENERGIA: "Energia", MENTAL: "Mental" }[dom.opcao]})`;
    case MoldeDomEnum.DOMINIO:
      return `${nome} (DT de ${dom.atributo ? NOME_ATRIBUTO[dom.atributo] : "personagem"})`;
    default: return nome;
  }
}

/** Os Fragmentos da ficha aberta: o que se põe, impõe, desperta, guarda e tira. */
@Injectable()
export class FragmentosAgente {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);

  readonly lista = computed<readonly AgenteFragmentoDto[]>(
    () => this.store.ficha()?.escolhas.fragmentos ?? [],
  );
  readonly dinheiro = this.inventario.dinheiro;
  readonly patente = this.inventario.patente;
  /** Um lugar vazio num Estojo inteiro. */
  readonly estojoLivre = computed(() => this.inventario.doLivro().find((item) =>
    item.item === ItemEnum.ESTOJO_DE_CONTENCAO && !item.quebrado
    && this.contarNoItem(item.id) < item.quantidade)?.id ?? null);
  /** Onde ainda cabe um fragmento acoplado. */
  readonly itensLivres = computed(() => {
    const forjados = new Set(this.lista().filter(({ uso }) => uso === FORJADO)
      .map(({ itemId }) => itemId));
    return this.inventario.doLivro().filter((item) =>
      item.item !== ItemEnum.ESTOJO_DE_CONTENCAO && podeUsarItem(item)
      && this.contarNoItem(item.id) < contarEncaixes(item, forjados.has(item.id)));
  });
  /** Os Forjados em par, que um descanso longo pode separar. */
  readonly pares = computed(() => this.lista().filter(({ uso }) => uso === FORJADO)
    .flatMap(({ itemId }) => this.inventario.doLivro().filter(({ id, modificacoes }) =>
      id === itemId && modificacoes.AKIMBO)));

  /** O que a ficha mostra dele, como está ou como ficaria. */
  numerar(fragmento: AgenteFragmentoDto): NumerosFragmentoDto | null {
    const [agente, calculado] = [this.store.entrada(), this.store.agente()];
    return agente && calculado && calcularNumerosFragmento({ agente, calculado, fragmento });
  }

  /** Se a Energia máxima aguenta mais este, ou este no lugar em que ficaria. */
  cabe(novo: AgenteFragmentoDto): boolean {
    const agente = this.store.agente();
    return !agente || podeCarregarFragmento({
      novo,
      fragmentos: this.lista(),
      itens: this.inventario.doLivro(),
      anomalia: agente.habilidades.includes(HabilidadeEnum.ANOMALIA),
      nivel: this.store.ficha()!.escolhas.nivel,
      energiaSemFragmentos: agente.energiaSemFragmentos,
    });
  }

  /** Entra solto, ou já com o item que virou: o Forjado e o item vão no mesmo envio. */
  adicionar(novo: FragmentoNovo, entrada: EntradaFragmento, forjar: ItemEnum | null): void {
    const compra = entrada === "COMPRADO" ? MERCADO_FRAGMENTO[novo.modulo]?.compra ?? 0 : 0;
    const base = { ...novo, id: crypto.randomUUID() };
    const paga: readonly MudancaDto[] = compra === 0 ? [] : [
      { tipo: "SOMAR", parte: "estado.dinheiro", diferenca: -compra },
    ];
    if (novo.forma === FORJADO && forjar !== null) {
      const item: ItemAgenteDto = {
        id: crypto.randomUUID(), item: forjar, quantidade: 1, modificacoes: {}, emUso: false,
        forjado: true,
      };
      const elemento: AgenteItemDto = { ...item, emUso: this.inventario.cabeEmUso(item) };
      this.store.mudar(
        { tipo: "POR", parte: "escolhas.itens", elemento },
        this.por({ ...base, uso: FORJADO, itemId: item.id }),
        ...paga,
      );
      return;
    }
    this.store.mudar(this.por({ ...base, uso: SOLTO }), ...paga);
  }

  alterar(id: string, campos: CamposFragmento): void {
    if (Object.keys(campos).length > 0) this.store.mudar(this.mexer(id, campos));
  }

  imporNaCarne({ id }: AgenteFragmentoDto): void {
    this.alterar(id, { uso: NA_CARNE, itemId: null });
  }

  acoplar({ id }: AgenteFragmentoDto, itemId: string): void {
    this.alterar(id, { uso: ACOPLADO, itemId });
  }

  /** No Estojo ele é inerte: o que estava Desperto adormece. */
  guardar({ desperto, id }: AgenteFragmentoDto): void {
    const itemId = this.estojoLivre();
    if (itemId === null) return;
    this.alterar(id, { uso: NO_ESTOJO, itemId, ...(desperto && { desperto: null }) });
  }

  /** Tira da carne, do item ou do Estojo. Da carne, deixa a Rejeição Biológica. */
  soltar({ id, uso }: AgenteFragmentoDto): void {
    this.store.mudar(
      this.mexer(id, { uso: SOLTO, itemId: null }),
      ...(uso === NA_CARNE
        ? [{ tipo: "DEFINIR", parte: "estado.rejeicaoBiologica", valor: true } as const] : []),
    );
  }

  /** A Fome foi cumprida. */
  despertar({ id }: AgenteFragmentoDto): void {
    this.alterar(id, { desperto: true });
  }

  /** A Exigência foi quebrada: adormece e espera o descanso longo. */
  quebrarExigencia({ id }: AgenteFragmentoDto): void {
    this.alterar(id, { desperto: null, exigenciaQuebrada: true });
  }

  usarFenomeno({ id, usosCena = 0 }: AgenteFragmentoDto): void {
    this.alterar(id, { usosCena: usosCena + 1 });
  }

  definirSustentoMental(ativo: boolean): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "estado.sustentoMentalAtivo", valor: ativo });
  }

  ativarAnomaliaBiologica(): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "estado.emAnomaliaBiologica", valor: true });
  }

  encerrarRejeicao(): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "estado.rejeicaoBiologica", valor: false });
  }

  /** Tira da ficha, vendendo ao LDA ou não. O Forjado leva o item, e o que estava nele. */
  tirar({ id, itemId, modulo, uso }: AgenteFragmentoDto, vender: boolean): void {
    const venda = vender ? MERCADO_FRAGMENTO[modulo]?.venda ?? 0 : 0;
    const forjado = uso === FORJADO && this.inventario.itens().find((item) => item.id === itemId);
    this.store.mudar(
      ...(forjado ? this.inventario.listarMudancasTirar(forjado)
        : [{ tipo: "TIRAR", parte: PARTE, id } as const]),
      ...(venda > 0
        ? [{ tipo: "SOMAR", parte: "estado.dinheiro", diferenca: venda } as const] : []),
    );
  }

  descansar(longo: boolean, separar: readonly string[]): void {
    const ficha = this.store.ficha();
    const mudancas = ficha ? descansar({ ficha, longo, separar }) : [];
    if (mudancas.length > 0) this.store.mudar(...mudancas);
  }

  private contarNoItem(item: string): number {
    return this.lista().filter(({ itemId }) => itemId === item).length;
  }

  private por(elemento: AgenteFragmentoDto): MudancaDto {
    return { tipo: "POR", parte: PARTE, elemento };
  }

  private mexer(id: string, campos: CamposFragmento): MudancaDto {
    return { tipo: "ALTERAR", parte: PARTE, id, campos };
  }
}
