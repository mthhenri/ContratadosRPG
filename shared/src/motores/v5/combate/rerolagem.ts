import { sortearDado } from "../comum";
import {
    rerolarDadoFormula, type FormulaRoladaDto as FormulaRolada, type SorteioDado,
} from "../rolagem";

// Uma Iniciativa rolada e os dados que a pessoa quer trocar.
export interface Rerolagem {
    readonly rolada: FormulaRolada;

    // A posição de cada dado escolhido.
    readonly escolhidos: readonly number[];

    // Quantos dados podem ser rolados de novo.
    readonly rerolagens: number;
}

// Abaixo disto, o dado novo tende a ser melhor que o que saiu.
const DADO_QUE_COMPENSA = 4;

/** Rola de novo os dados escolhidos, uma vez cada. O novo vale mesmo se for pior. */
export function rerolarDados(
    { rolada, escolhidos, rerolagens }: Rerolagem, sortear: SorteioDado = sortearDado,
): FormulaRolada {
    // Um dado repetido na lista conta uma vez, e um que não existe não gasta a rerolagem.
    const validos = [...new Set(escolhidos)].filter((indice) => rolada.dados[indice] !== undefined);

    return validos
        .slice(0, Math.max(0, rerolagens))
        .reduce((atual, indice) => rerolarDadoFormula(atual, indice, sortear), rolada);
}

/**
 * Rola de novo os piores dados, para quando o Mestre rola por todos de uma vez. Um dado de 4 ou
 * mais fica. A regra deixa a escolha com a pessoa, e quem a segue é `rerolarDados`.
 */
export function rerolarPiores(
    rolada: FormulaRolada, rerolagens: number, sortear: SorteioDado = sortearDado,
): FormulaRolada {
    const escolhidos = rolada.dados
        .map(({ valor }, indice) => ({ indice, valor }))
        .filter(({ valor }) => valor < DADO_QUE_COMPENSA)
        .sort((primeiro, segundo) => primeiro.valor - segundo.valor)
        .map(({ indice }) => indice);

    return rerolarDados({ rolada, escolhidos, rerolagens }, sortear);
}
