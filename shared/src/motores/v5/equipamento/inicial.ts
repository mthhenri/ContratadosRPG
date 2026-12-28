import { normalizarPeso } from "../comum";
import type { ItemAgenteDto } from "./equipamento.dtos";
import { ITENS } from "./itens.dados";
import { contarVagas } from "./modificacoes";

/** Limites do equipamento inicial. O que sobrar se perde. */
export const EQUIPAMENTO_INICIAL = { custo: 2500, peso: 5 } as const;

/**
 * Confere o equipamento inicial: até D$ 2.500 e 5 de peso, só itens da loja sem modificação.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Dinheiro e Equipamento Inicial".
 */
export function validarEquipamentoInicial(itens: readonly ItemAgenteDto[]): readonly string[] {
    const somar = (campo: "custo" | "peso"): number => normalizarPeso(itens.reduce(
        (total, { item, quantidade }) => total + ITENS[item][campo] * quantidade, 0,
    ));
    const problemas: string[] = [];
    if (somar("custo") > EQUIPAMENTO_INICIAL.custo) {
        problemas.push(`O equipamento inicial vai até D$ ${EQUIPAMENTO_INICIAL.custo}.`);
    }
    if (somar("peso") > EQUIPAMENTO_INICIAL.peso) {
        problemas.push(`O equipamento inicial vai até ${EQUIPAMENTO_INICIAL.peso} de peso.`);
    }
    if (itens.some(({ modificacoes }) => contarVagas(modificacoes) > 0)) {
        problemas.push("O equipamento inicial não paga modificações.");
    }
    return problemas;
}
