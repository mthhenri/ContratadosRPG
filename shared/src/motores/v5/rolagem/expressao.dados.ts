import { SubtipoDanoEnum, TipoDanoEnum } from "../enums";

const { FISICO, QUIMICO } = TipoDanoEnum;

// De que tipo é cada subtipo. Livro: "Dano".
export const TIPO_POR_SUBTIPO: Readonly<Record<SubtipoDanoEnum, TipoDanoEnum>> = {
    [SubtipoDanoEnum.CORTE]: FISICO,
    [SubtipoDanoEnum.IMPACTO]: FISICO,
    [SubtipoDanoEnum.PERFURACAO]: FISICO,
    [SubtipoDanoEnum.FOGO]: QUIMICO,
    [SubtipoDanoEnum.FRIO]: QUIMICO,
    [SubtipoDanoEnum.ELETRICO]: QUIMICO,
    [SubtipoDanoEnum.ACIDO]: QUIMICO,
    [SubtipoDanoEnum.TOXICO]: QUIMICO,
};

// Limites do site, e não do livro: uma expressão absurda não pode travar quem a lê.
export const TAMANHO_MAXIMO_EXPRESSAO = 200;
export const REPETICOES_MAXIMAS = 20;

// Quantos dados um passo pode rolar, já com os que explodem.
export const DADOS_MAXIMOS = 100;
