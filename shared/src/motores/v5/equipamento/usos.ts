import { CategoriaItemEnum, ItemEnum } from "../enums";
import { CENAS_MUNICAO } from "./armas.dados";
import type { ItemAgenteDto, UsoItemGastarDto } from "./equipamento.dtos";
import { ITENS } from "./itens.dados";

/** Itens Operacionais gastos ao usar. Fonte: docs/core/sistema-v5.0.0.md — "Consumíveis". */
export const OPERACIONAIS_CONSUMIVEIS: readonly ItemEnum[] = [
    ItemEnum.REFEICAO, ItemEnum.RACAO_ENERGETICA, ItemEnum.REFEICAO_PROTEICA,
    ItemEnum.REFEICAO_COMPLETA, ItemEnum.ENERGETICO_SIMPLES, ItemEnum.ENERGETICO_REFORCADO,
    ItemEnum.ENERGETICO_CONCENTRADO, ItemEnum.PILULA_DE_ADRENALINA,
    ItemEnum.ADESIVO_DE_LIBERACAO_LENTA, ItemEnum.CARGA_VITAL, ItemEnum.CONFORTO_PESSOAL,
    ItemEnum.TANQUE_DE_OXIGENIO, ItemEnum.SINALIZADOR,
];

/** Usos de cada unidade. Fonte: docs/core/sistema-v5.0.0.md — "Kits e Ferramentas" (Lockpick). */
const USOS_LOCKPICK = 3;

/** Cenas que uma munição dura: a Munição Extra soma 1 na compra e 2 no 3º empilhamento. */
export function calcularCenasMunicao(
    { item, modificacoes }: Pick<ItemAgenteDto, "item" | "modificacoes">,
): number {
    return (CENAS_MUNICAO[item] ?? 0) + Math.max(0, (modificacoes.MUNICAO_EXTRA ?? 0) - 1);
}

/**
 * Quantas cenas ou usos cada unidade tem: 1 no que se gasta inteiro, e `null` no que não se gasta.
 * Só o Desfibrilador, entre os Medicinais, não se gasta: ele quebra.
 */
export function contarUsosItem(
    dto: Pick<ItemAgenteDto, "item" | "modificacoes">,
): number | null {
    const { item } = dto;
    const { categoria } = ITENS[item];
    if (categoria === CategoriaItemEnum.MUNICAO) return calcularCenasMunicao(dto);
    if (item === ItemEnum.LOCKPICK) return USOS_LOCKPICK;
    const seGasta = categoria === CategoriaItemEnum.EXPLOSIVO
        || (categoria === CategoriaItemEnum.MEDICINAL && item !== ItemEnum.DESFIBRILADOR)
        || OPERACIONAIS_CONSUMIVEIS.includes(item);
    return seGasta ? 1 : null;
}

/** O que sobra depois de gastar. Uma unidade que acaba no meio passa o resto para a próxima. */
export function gastarUso(
    { quantidade, gastos, usos, gasto }: UsoItemGastarDto,
): { readonly quantidade: number; readonly gastos: number } {
    const total = gastos + gasto;
    const restantes = Math.max(0, quantidade - Math.floor(total / usos));
    return { quantidade: restantes, gastos: restantes > 0 ? total % usos : 0 };
}
