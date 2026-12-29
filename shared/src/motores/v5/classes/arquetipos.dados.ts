import { ArquetipoEnum, AtributoEnum, ClasseEnum } from "../enums";

// Os pontos que já vêm na criação. Cada lista é um ponto, e o jogador escolhe um atributo dela.
// Quando só há um, ele é fixo.
export type OpcoesBonus = readonly (readonly AtributoEnum[])[];

// O que o livro define para um arquétipo.
export interface Arquetipo {
    readonly nome: string;
    readonly classe: ClasseEnum;
    readonly bonusAtributo: OpcoesBonus;
}

const {
    DESTREZA, INTELECTO, FORCA, MEDICINA, LUTA, SENTIDOS, PONTARIA, SOCIAL, VIGOR, VONTADE,
} = AtributoEnum;

const MENOS_LUTA_E_PONTARIA: readonly AtributoEnum[] = Object.values(AtributoEnum)
    .filter((atributo) => atributo !== LUTA && atributo !== PONTARIA);

export const NOME_CLASSE: Readonly<Record<ClasseEnum, string>> = {
    [ClasseEnum.COMBATENTE]: "Combatente",
    [ClasseEnum.ESPECIALISTA]: "Especialista",
    [ClasseEnum.SUPORTE]: "Suporte",
    [ClasseEnum.EXPERIMENTO_BESTIAL]: "Experimento Bestial",
    [ClasseEnum.EXPERIMENTO_ARTIFICIAL]: "Experimento Artificial",
    [ClasseEnum.EXPERIMENTO_HIBRIDO]: "Experimento Híbrido",
};

// Livro: "Classes e Arquétipos".
export const ARQUETIPOS: Readonly<Record<ArquetipoEnum, Arquetipo>> = {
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

// O que o livro define para um Experimento.
export interface Experimento {
    readonly origem: ClasseEnum;
    readonly bonusAtributo: OpcoesBonus;
}

// O Experimento abdica do arquétipo. O Híbrido escolhe dois atributos diferentes.
//
// Livro: "Subclasse: Experimentos".
export const EXPERIMENTOS: Readonly<Partial<Record<ClasseEnum, Experimento>>> = {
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
