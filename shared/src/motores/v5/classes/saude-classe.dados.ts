import { ClasseEnum } from "../enums";

/** Base e Progressão de Vida e de Energia de uma classe. */
export interface SaudeClasseDto {
    readonly vidaBase: number;
    readonly vidaProgressao: number;
    readonly energiaBase: number;
    readonly energiaProgressao: number;
}

/**
 * Vida e Energia de cada classe. O Experimento usa a Base da classe de origem, com +1 em cada
 * Progressão.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Classes e Arquétipos" e "Subclasse: Experimentos".
 */
export const SAUDE_POR_CLASSE: Readonly<Record<ClasseEnum, SaudeClasseDto>> = {
    [ClasseEnum.COMBATENTE]: {
        vidaBase: 50, vidaProgressao: 3, energiaBase: 10, energiaProgressao: 2,
    },
    [ClasseEnum.ESPECIALISTA]: {
        vidaBase: 30, vidaProgressao: 1, energiaBase: 20, energiaProgressao: 3,
    },
    [ClasseEnum.SUPORTE]: {
        vidaBase: 40, vidaProgressao: 2, energiaBase: 15, energiaProgressao: 2,
    },
    [ClasseEnum.EXPERIMENTO_BESTIAL]: {
        vidaBase: 50, vidaProgressao: 4, energiaBase: 10, energiaProgressao: 3,
    },
    [ClasseEnum.EXPERIMENTO_ARTIFICIAL]: {
        vidaBase: 30, vidaProgressao: 2, energiaBase: 20, energiaProgressao: 4,
    },
    [ClasseEnum.EXPERIMENTO_HIBRIDO]: {
        vidaBase: 40, vidaProgressao: 3, energiaBase: 15, energiaProgressao: 3,
    },
};
