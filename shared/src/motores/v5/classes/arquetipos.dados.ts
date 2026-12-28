import { ArquetipoEnum, AtributoEnum, ClasseEnum } from "../enums";

/**
 * Pontos que já vêm na criação. Cada lista é um ponto, e o jogador escolhe um atributo dela; quando
 * só há um, ele é fixo.
 */
export type BonusAtributoOpcoesDto = readonly (readonly AtributoEnum[])[];

export interface ArquetipoDefinicaoDto {
    readonly nome: string;
    readonly classe: ClasseEnum;
    readonly bonusAtributo: BonusAtributoOpcoesDto;
}

const {
    DESTREZA, INTELECTO, FORCA, MEDICINA, LUTA, SENTIDOS, PONTARIA, SOCIAL, VIGOR, VONTADE,
} = AtributoEnum;
const MENOS_LUTA_E_PONTARIA: readonly AtributoEnum[] = Object.values(AtributoEnum)
    .filter((atributo) => atributo !== LUTA && atributo !== PONTARIA);

/** Fonte: docs/core/sistema-v5.0.0.md — "Classes e Arquétipos". */
export const ARQUETIPOS: Readonly<Record<ArquetipoEnum, ArquetipoDefinicaoDto>> = {
    [ArquetipoEnum.GUERREIRO]: {
        nome: "Guerreiro", classe: ClasseEnum.COMBATENTE, bonusAtributo: [[LUTA], [FORCA]],
    },
    [ArquetipoEnum.ARTILHEIRO]: {
        nome: "Artilheiro", classe: ClasseEnum.COMBATENTE, bonusAtributo: [[PONTARIA], [DESTREZA]],
    },
    [ArquetipoEnum.VANGUARDA]: {
        nome: "Vanguarda", classe: ClasseEnum.COMBATENTE, bonusAtributo: [[VIGOR], [FORCA]],
    },
    [ArquetipoEnum.ENGENHEIRO]: {
        nome: "Engenheiro", classe: ClasseEnum.ESPECIALISTA,
        bonusAtributo: [[INTELECTO], [FORCA, DESTREZA]],
    },
    [ArquetipoEnum.ASSASSINO]: {
        nome: "Assassino", classe: ClasseEnum.ESPECIALISTA,
        bonusAtributo: [[DESTREZA], [LUTA, PONTARIA]],
    },
    [ArquetipoEnum.ANALISTA]: {
        nome: "Analista", classe: ClasseEnum.ESPECIALISTA,
        bonusAtributo: [[INTELECTO], MENOS_LUTA_E_PONTARIA],
    },
    [ArquetipoEnum.PARAMEDICO]: {
        nome: "Paramédico", classe: ClasseEnum.SUPORTE, bonusAtributo: [[MEDICINA], [VONTADE]],
    },
    [ArquetipoEnum.DIPLOMATA]: {
        nome: "Diplomata", classe: ClasseEnum.SUPORTE, bonusAtributo: [[SOCIAL], [INTELECTO]],
    },
    [ArquetipoEnum.COMANDANTE]: {
        nome: "Comandante", classe: ClasseEnum.SUPORTE, bonusAtributo: [[INTELECTO], [VONTADE]],
    },
};

export interface ExperimentoDefinicaoDto {
    readonly origem: ClasseEnum;
    readonly bonusAtributo: BonusAtributoOpcoesDto;
}

/**
 * O Experimento abdica do arquétipo. O Híbrido escolhe dois atributos diferentes.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Subclasse: Experimentos".
 */
export const EXPERIMENTOS: Readonly<Partial<Record<ClasseEnum, ExperimentoDefinicaoDto>>> = {
    [ClasseEnum.EXPERIMENTO_BESTIAL]: {
        origem: ClasseEnum.COMBATENTE, bonusAtributo: [[FORCA], [VIGOR]],
    },
    [ClasseEnum.EXPERIMENTO_ARTIFICIAL]: {
        origem: ClasseEnum.ESPECIALISTA, bonusAtributo: [[INTELECTO], [SENTIDOS]],
    },
    [ClasseEnum.EXPERIMENTO_HIBRIDO]: {
        origem: ClasseEnum.SUPORTE,
        bonusAtributo: [MENOS_LUTA_E_PONTARIA, MENOS_LUTA_E_PONTARIA],
    },
};
