import type { FormulaDto as Formula } from "../comum";
import { ArmaNpcEnum, CategoriaNpcEnum } from "../enums";

// Pontos de cada ataque simples. A posição na lista é o Nível, do 0 ao 20.
//
// Guia: "Pontos de Dano".
export const PONTOS_ATAQUE_NPC: readonly number[] = [
    15, 15, 20, 35, 40, 40, 45, 45, 50, 50, 55,
    55, 60, 60, 65, 65, 70, 70, 75, 75, 80,
];

// O que o crítico soma num ataque de dano fixo.
export const CRITICO_FIXO = 10;

/** Uma arma da tabela, com os dados em pares de quantidade e faces. */
function criarArma(fixo: number, ...dados: readonly (readonly [number, number])[]): Formula {
    return { dados: dados.map(([quantidade, faces]) => ({ quantidade, faces })), fixo };
}

const { CORPO_A_CORPO, FUZIL, PISTOLA, RIFLE } = ArmaNpcEnum;

// A arma como ela fica no chão quando ele cai, com as modificações da Patente. No corpo a corpo,
// quem a pegar soma o próprio atributo.
//
// Guia: "A Arma, por Categoria".
export const ARMAS_NPC: Readonly<
    Record<CategoriaNpcEnum, Readonly<Partial<Record<ArmaNpcEnum, Formula>>>>
> = {
    [CategoriaNpcEnum.CIVIL]: {
        [PISTOLA]: criarArma(0, [1, 6]),
        [CORPO_A_CORPO]: criarArma(0, [2, 6]),
    },
    [CategoriaNpcEnum.OPERATIVO]: {
        [PISTOLA]: criarArma(3, [2, 6]),
        [FUZIL]: criarArma(4, [2, 8]),
        [RIFLE]: criarArma(5, [2, 10]),
        [CORPO_A_CORPO]: criarArma(6, [3, 6]),
    },
    [CategoriaNpcEnum.VETERANO]: {
        [PISTOLA]: criarArma(6, [1, 8], [2, 6]),
        [FUZIL]: criarArma(8, [1, 10], [2, 8]),
        [RIFLE]: criarArma(10, [1, 12], [2, 10]),
        [CORPO_A_CORPO]: criarArma(12, [2, 8], [2, 6]),
    },
    [CategoriaNpcEnum.ELITE]: {
        [PISTOLA]: criarArma(12, [1, 8], [2, 6]),
        [FUZIL]: criarArma(16, [1, 10], [2, 8]),
        [RIFLE]: criarArma(20, [1, 12], [2, 10]),
        [CORPO_A_CORPO]: criarArma(12, [2, 8], [2, 6]),
    },
    [CategoriaNpcEnum.LENDARIO]: {
        [PISTOLA]: criarArma(18, [1, 10], [3, 6]),
        [FUZIL]: criarArma(24, [1, 12], [3, 8]),
        [RIFLE]: criarArma(30, [1, 12], [3, 10]),
        [CORPO_A_CORPO]: criarArma(18, [2, 10], [3, 6]),
    },
};
