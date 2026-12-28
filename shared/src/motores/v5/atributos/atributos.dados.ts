import { AtributoEnum } from "../enums";

// Todos os atributos, na ordem do livro.
export const ATRIBUTOS: readonly AtributoEnum[] = Object.values(AtributoEnum);

export const NOME_ATRIBUTO: Readonly<Record<AtributoEnum, string>> = {
    [AtributoEnum.DESTREZA]: "Destreza",
    [AtributoEnum.INTELECTO]: "Intelecto",
    [AtributoEnum.FORCA]: "Força",
    [AtributoEnum.MEDICINA]: "Medicina",
    [AtributoEnum.LUTA]: "Luta",
    [AtributoEnum.SENTIDOS]: "Sentidos",
    [AtributoEnum.PONTARIA]: "Pontaria",
    [AtributoEnum.SOCIAL]: "Social",
    [AtributoEnum.VIGOR]: "Vigor",
    [AtributoEnum.VONTADE]: "Vontade",
};

export const ATRIBUTOS_FISICOS: readonly AtributoEnum[] = [
    AtributoEnum.DESTREZA, AtributoEnum.FORCA, AtributoEnum.LUTA, AtributoEnum.PONTARIA,
    AtributoEnum.VIGOR,
];

export const ATRIBUTOS_MENTAIS: readonly AtributoEnum[] = [
    AtributoEnum.INTELECTO, AtributoEnum.MEDICINA, AtributoEnum.SENTIDOS, AtributoEnum.SOCIAL,
    AtributoEnum.VONTADE,
];

// Pontos livres da criação, sem contar o ponto base de cada atributo e o bônus do arquétipo.
export const PONTOS_LIVRES_CRIACAO = 4;

// Na criação, um atributo vai até 3, e os demais, até 2. Depois dela, todos vão até 6.
export const TETO_MAIOR_ATRIBUTO_CRIACAO = 3;
export const TETO_DEMAIS_ATRIBUTOS_CRIACAO = 2;
export const TETO_ATRIBUTO = 6;

// Pontos de atributo que uma Maestria custa.
export const CUSTO_MAESTRIA = 2;
