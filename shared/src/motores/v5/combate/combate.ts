import { sortearDado } from "../comum";
import { CONDICOES } from "../estado";
import {
    rerolarDadoFormula, type FormulaRoladaDto, type SorteioDado,
} from "../rolagem";
import {
    calcularDadosIniciativa, calcularRerolagensIniciativa, type IniciativaParticipanteDto,
} from "../testes";
import type {
    AvulsoIniciativaCalculadaDto, AvulsoIniciativaDto, CondicaoEmCombateDto,
    CondicaoEmCombateMontarDto, IniciativaRerolarDto,
} from "./combate.dtos";

/** Abaixo disto, o dado novo tende a ser melhor que o que saiu. */
const DADO_QUE_COMPENSA = 4;

/** Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações". */
export function calcularIniciativaAvulso(
    { destreza, sentidos }: AvulsoIniciativaDto,
): AvulsoIniciativaCalculadaDto {
    const { total } = calcularDadosIniciativa({ destreza });
    return {
        formula: { dados: [{ quantidade: total, faces: 6 }], fixo: 0 },
        rerolagens: calcularRerolagensIniciativa(total, sentidos),
    };
}

/**
 * Rola de novo os dados que a pessoa escolheu, uma vez cada, até o limite dos Sentidos. O novo vale
 * mesmo se for pior.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações".
 */
export function rerolarIniciativa(
    { rolada, escolhidos, rerolagens }: IniciativaRerolarDto, sortear: SorteioDado = sortearDado,
): FormulaRoladaDto {
    return [...new Set(escolhidos)]
        .filter((indice) => rolada.dados[indice] !== undefined)
        .slice(0, Math.max(0, rerolagens))
        .reduce((atual, indice) => rerolarDadoFormula(atual, indice, sortear), rolada);
}

/**
 * Rola de novo os piores dados, até o limite, quando o Mestre rola por todos de uma vez. Um dado de
 * 4 ou mais fica. É só para a tela de hoje: a regra deixa a escolha com a pessoa, e quem a segue é
 * `rerolarIniciativa`.
 */
export function rerolarPioresIniciativa(
    rolada: FormulaRoladaDto, rerolagens: number, sortear: SorteioDado = sortearDado,
): FormulaRoladaDto {
    const escolhidos = rolada.dados
        .map(({ valor }, indice) => ({ indice, valor }))
        .filter(({ valor }) => valor < DADO_QUE_COMPENSA)
        .sort((primeiro, segundo) => primeiro.valor - segundo.valor)
        .map(({ indice }) => indice);
    return rerolarIniciativa({ rolada, escolhidos, rerolagens }, sortear);
}

/** Se a regra não separa os dois, e a ordem entre eles é da mesa. */
export function empatamNaIniciativa(
    primeiro: IniciativaParticipanteDto, segundo: IniciativaParticipanteDto,
): boolean {
    return primeiro.resultado === segundo.resultado
        && primeiro.destreza === segundo.destreza
        && primeiro.ehJogador === segundo.ehJogador;
}

export function montarCondicaoEmCombate(
    { acumulos, condicao, faces, turnos }: CondicaoEmCombateMontarDto,
): CondicaoEmCombateDto {
    return {
        nome: CONDICOES[condicao].nome,
        condicao,
        rodadasRestantes: turnos ?? null,
        /** Na 5.0.0 ninguém perde o turno sozinho: o site avisa e a mesa decide. */
        perdeTurno: false,
        ...(acumulos === undefined ? {} : { acumulos }),
        ...(faces === undefined ? {} : { faces }),
    };
}

/**
 * O fim do turno de quem não tem ficha: cada condição com tempo conta um, e a que chega ao fim sai.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Condições".
 */
export function passarTurnoCondicoes<
    TCondicao extends { readonly rodadasRestantes: number | null },
>(condicoes: readonly TCondicao[]): {
    readonly condicoes: readonly TCondicao[]; readonly expiradas: readonly TCondicao[];
} {
    const expira = ({ rodadasRestantes }: TCondicao): boolean =>
        rodadasRestantes !== null && rodadasRestantes <= 1;
    return {
        expiradas: condicoes.filter(expira),
        condicoes: condicoes.filter((condicao) => !expira(condicao)).map((condicao) =>
            (condicao.rodadasRestantes === null ? condicao
                : { ...condicao, rodadasRestantes: condicao.rodadasRestantes - 1 })),
    };
}
