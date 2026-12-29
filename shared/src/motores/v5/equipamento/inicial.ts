import { normalizarPeso } from "../comum";
import { contarVagas, type ItemAgente } from "./item-agente";
import { ITENS } from "./itens.dados";

// Até onde vai o equipamento inicial. O que sobrar se perde.
export const EQUIPAMENTO_INICIAL = { custo: 2500, peso: 5 } as const;

/**
 * O que não fecha no equipamento inicial: até D$ 2.500 e 5 de peso, só com itens da loja sem
 * modificação.
 *
 * Livro: "Dinheiro e Equipamento Inicial".
 */
export function validarEquipamentoInicial(itens: readonly ItemAgente[]): readonly string[] {
    const { custo, peso } = EQUIPAMENTO_INICIAL;

    const somar = (campo: "custo" | "peso"): number => normalizarPeso(itens.reduce(
        (total, { item, quantidade }) => total + ITENS[item][campo] * quantidade, 0,
    ));

    const problemas: string[] = [];

    if (somar("custo") > custo) problemas.push(`O equipamento inicial vai até D$ ${custo}.`);
    if (somar("peso") > peso) problemas.push(`O equipamento inicial vai até ${peso} de peso.`);

    if (itens.some(({ modificacoes }) => contarVagas(modificacoes) > 0)) {
        problemas.push("O equipamento inicial não paga modificações.");
    }

    return problemas;
}
