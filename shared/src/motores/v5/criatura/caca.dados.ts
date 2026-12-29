import { JeitoCacaEnum } from "../enums";

// As casas que alguém anda nas rodadas ímpares e nas pares.
export type PassoAlternado = readonly [impar: number, par: number];

// O passo de uma criatura pelo deslocamento, da mais lenta para a mais rápida.
//
// Guia: "Passo das Criaturas".
export const PASSOS_CRIATURA: readonly {
    readonly nome: string; readonly metros: number; readonly passo: PassoAlternado;
}[] = [
    { nome: "Lenta", metros: 6, passo: [1, 1] },
    { nome: "Cadência humana", metros: 9, passo: [1, 2] },
    { nome: "Predadora", metros: 12, passo: [2, 3] },
    { nome: "Rápida", metros: 16, passo: [3, 4] },
    { nome: "Muito rápida", metros: 20, passo: [4, 4] },
    { nome: "Extrema", metros: Infinity, passo: [5, 5] },
];

// O que a criatura faz com quem alcança. Quem mata fixa na vítima; quem solta ataca uma vez e não
// anda na rodada seguinte.
export type AoAlcancar = "MATA" | "SOLTA";

// A sugestão é vazia quando o Mestre escolhe.
//
// Guia: "Jeito de Caçar" e "Ao Alcançar".
export const JEITOS_CACA: Readonly<Record<JeitoCacaEnum, {
    readonly nome: string; readonly aoAlcancar: AoAlcancar | null;
}>> = {
    [JeitoCacaEnum.PERSISTENTE]: { nome: "Persistente", aoAlcancar: "MATA" },
    [JeitoCacaEnum.FRENETICA]: { nome: "Frenética", aoAlcancar: "MATA" },
    [JeitoCacaEnum.FAMINTA]: { nome: "Faminta", aoAlcancar: "MATA" },
    [JeitoCacaEnum.EMBOSCADORA]: { nome: "Emboscadora", aoAlcancar: "SOLTA" },
    [JeitoCacaEnum.BRINCALHONA]: { nome: "Brincalhona", aoAlcancar: "SOLTA" },
    [JeitoCacaEnum.ATRAIDA_PELO_RUIDO]: { nome: "Atraída pelo Ruído", aoAlcancar: null },
    [JeitoCacaEnum.CERCADORA]: { nome: "Cercadora", aoAlcancar: null },
    [JeitoCacaEnum.ENXAME]: { nome: "Enxame", aoAlcancar: null },
};
