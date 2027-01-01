import { AlcanceEnum, NumeroAgenteEnum, SubtipoDanoEnum } from "../enums";

const {
    ATRIBUTO, BLOQUEAR, DADOS_INICIATIVA, DADOS_TESTE, DEFESA, DESLOCAMENTO, DT_ATRIBUTO,
    DT_PERSONAGEM, ENERGIA_MAXIMA, ESQUIVAR, INVENTARIO, LIMITE_AMPLIFICADORES, LIMITE_GASTO,
    LIMITE_TRAUMAS, RESISTENCIA_DANO, RESISTENCIA_TIPO, RESISTIR, UNIDADE_ENERGIA, VALOR_INICIATIVA,
    VALOR_TESTE, VIDA_MAXIMA, VIDA_POR_NIVEL,
} = NumeroAgenteEnum;

// Os números que aceitam ajuste na mão (autor, 28/12/2026; o bônus do teste, 31/12/2026).
export const NUMEROS_AJUSTAVEIS: readonly NumeroAgenteEnum[] = [
    ATRIBUTO, VALOR_TESTE, VIDA_MAXIMA, ENERGIA_MAXIMA, LIMITE_GASTO, DEFESA, ESQUIVAR, BLOQUEAR, RESISTIR,
    RESISTENCIA_DANO, RESISTENCIA_TIPO, DESLOCAMENTO, INVENTARIO, DT_ATRIBUTO, DT_PERSONAGEM,
];

// Estes existem uma vez para cada atributo.
export const NUMEROS_POR_ATRIBUTO: readonly NumeroAgenteEnum[] = [
    ATRIBUTO, DADOS_TESTE, VALOR_TESTE, DT_ATRIBUTO,
];

export const NOME_NUMERO: Readonly<Record<NumeroAgenteEnum, string>> = {
    [VIDA_MAXIMA]: "Vida máxima",
    [VIDA_POR_NIVEL]: "Vida por Nível",
    [ENERGIA_MAXIMA]: "Energia máxima",
    [LIMITE_GASTO]: "Limite de gasto",
    [UNIDADE_ENERGIA]: "Energia por descanso",
    [DEFESA]: "Defesa",
    [ESQUIVAR]: "Esquivar",
    [BLOQUEAR]: "Bloquear",
    [RESISTIR]: "Resistir",
    [RESISTENCIA_DANO]: "Resistência a dano",
    [DT_PERSONAGEM]: "DT de personagem",
    [DESLOCAMENTO]: "Deslocamento",
    [INVENTARIO]: "Inventário",
    [DADOS_INICIATIVA]: "Dados de Iniciativa",
    [VALOR_INICIATIVA]: "Bônus de Iniciativa",
    [LIMITE_AMPLIFICADORES]: "Limite de Amplificadores",
    [LIMITE_TRAUMAS]: "Limite de Traumas",
    [ATRIBUTO]: "Atributo",
    [DADOS_TESTE]: "Dados do teste",
    [VALOR_TESTE]: "Bônus do teste",
    [DT_ATRIBUTO]: "DT",
    [RESISTENCIA_TIPO]: "Resistência",
};

export const NOME_SUBTIPO_DANO: Readonly<Record<SubtipoDanoEnum, string>> = {
    [SubtipoDanoEnum.CORTE]: "Corte",
    [SubtipoDanoEnum.IMPACTO]: "Impacto",
    [SubtipoDanoEnum.PERFURACAO]: "Perfuração",
    [SubtipoDanoEnum.FOGO]: "Fogo",
    [SubtipoDanoEnum.FRIO]: "Frio",
    [SubtipoDanoEnum.ELETRICO]: "Elétrico",
    [SubtipoDanoEnum.ACIDO]: "Ácido",
    [SubtipoDanoEnum.TOXICO]: "Tóxico",
};

export const NOME_ALCANCE: Readonly<Record<AlcanceEnum, string>> = {
    [AlcanceEnum.CORPO_A_CORPO]: "Corpo a corpo",
    [AlcanceEnum.CURTO]: "Curto",
    [AlcanceEnum.MEDIO]: "Médio",
    [AlcanceEnum.LONGO]: "Longo",
    [AlcanceEnum.LONGINQUO]: "Longínquo",
};
