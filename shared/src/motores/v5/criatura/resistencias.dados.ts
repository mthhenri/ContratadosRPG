import { SubtipoDanoEnum, TipoDanoEnum } from "../enums";

// O que uma resistência, imunidade ou Fraqueza cobre: o tipo inteiro ou um subtipo dele.
export interface AlvoDano {
    readonly tipo: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

// Uma resistência ou uma Fraqueza, com o valor dela.
export interface ValorContraDano extends AlvoDano {
    readonly valor: number;
}

// O que protege uma criatura e o que a fere mais.
export interface ProtecaoCriatura {
    // Vale contra qualquer dano.
    readonly resistenciaDano?: number;

    readonly resistencias: readonly ValorContraDano[];
    readonly imunidades?: readonly AlvoDano[];

    // A primeira é a obrigatória. As outras dão pontos de Resistência.
    readonly fraquezas: readonly ValorContraDano[];
}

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

// Pontos por 1 de resistência a dano, que vale contra todos os tipos.
export const PRECO_RESISTENCIA_DANO = 3;

// A menor Fraqueza que ainda dá pontos.
export const FRAQUEZA_EXTRA_MINIMA = 5;
