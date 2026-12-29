import { CategoriaItemEnum, ItemEnum } from "../enums";
import { CENAS_MUNICAO } from "./armas.dados";
import { ITENS } from "./itens.dados";
import type { ItemModificado } from "./leitor-modificacoes";

// O que se gasta ao usar e quanto dura.
//
// Livro: "Munições", "Consumíveis" e "Kits e Ferramentas" (Lockpick).

// Um gasto de cenas ou de usos.
export interface GastoUso {
    readonly quantidade: number;

    // Cenas ou usos já gastos da unidade aberta.
    readonly gastos: number;

    // Quantos cada unidade tem.
    readonly usos: number;

    // Quantos saem agora: 2 na munição de um par.
    readonly gasto: number;
}

// Os itens Operacionais que se gastam ao usar.
export const OPERACIONAIS_CONSUMIVEIS: readonly ItemEnum[] = [
    ItemEnum.REFEICAO, ItemEnum.RACAO_ENERGETICA, ItemEnum.REFEICAO_PROTEICA,
    ItemEnum.REFEICAO_COMPLETA, ItemEnum.ENERGETICO_SIMPLES, ItemEnum.ENERGETICO_REFORCADO,
    ItemEnum.ENERGETICO_CONCENTRADO, ItemEnum.PILULA_DE_ADRENALINA,
    ItemEnum.ADESIVO_DE_LIBERACAO_LENTA, ItemEnum.CARGA_VITAL, ItemEnum.CONFORTO_PESSOAL,
    ItemEnum.TANQUE_DE_OXIGENIO, ItemEnum.SINALIZADOR,
];

const USOS_LOCKPICK = 3;

/** Cenas = as da munição + Munição Extra, que soma 1 na compra e 2 no 3º empilhamento. */
export function calcularCenasMunicao(
    { item, modificacoes }: Pick<ItemModificado, "item" | "modificacoes">,
): number {
    // A compra da Munição Extra já ocupa 2 empilhamentos.
    const extras = Math.max(0, (modificacoes.MUNICAO_EXTRA ?? 0) - 1);

    return (CENAS_MUNICAO[item] ?? 0) + extras;
}

/** Quantas cenas ou usos cada unidade tem: 1 no que se gasta inteiro, nada no que não se gasta. */
export function contarUsosItem(
    { item, modificacoes }: Pick<ItemModificado, "item" | "modificacoes">,
): number | null {
    const { EXPLOSIVO, MEDICINAL, MUNICAO } = CategoriaItemEnum;
    const { categoria } = ITENS[item];

    if (categoria === MUNICAO) return calcularCenasMunicao({ item, modificacoes });
    if (item === ItemEnum.LOCKPICK) return USOS_LOCKPICK;

    // Entre os Medicinais, só o Desfibrilador não se gasta: ele quebra.
    if (item === ItemEnum.DESFIBRILADOR) return null;

    const seGasta = categoria === EXPLOSIVO || categoria === MEDICINAL
        || OPERACIONAIS_CONSUMIVEIS.includes(item);

    return seGasta ? 1 : null;
}

/** O que sobra depois de gastar. A unidade que acaba no meio passa o resto para a próxima. */
export function gastarUso(
    { quantidade, gastos, usos, gasto }: GastoUso,
): { readonly quantidade: number; readonly gastos: number } {
    const total = gastos + gasto;
    const restantes = Math.max(0, quantidade - Math.floor(total / usos));

    return { quantidade: restantes, gastos: restantes > 0 ? total % usos : 0 };
}
