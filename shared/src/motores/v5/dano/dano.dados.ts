import { CondicaoEnum, ModificacaoEnum, SubtipoDanoEnum, TipoDanoEnum } from "../enums";
import type { TipoDanoCompleto } from "../equipamento";

const { EXPLOSAO, FISICO, QUIMICO } = TipoDanoEnum;

// O tipo novo de cada modificação que troca o tipo. Livro: "Troca de Tipo".
export const TIPOS_TROCA: Readonly<Partial<Record<ModificacaoEnum, TipoDanoCompleto>>> = {
    [ModificacaoEnum.PLASMA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.FOGO },
    [ModificacaoEnum.EXPLOSIVA]: { tipo: EXPLOSAO },
    [ModificacaoEnum.ACIDA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.ACIDO },
    [ModificacaoEnum.CRIOGENICA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.FRIO },
    [ModificacaoEnum.GALVANICA]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.ELETRICO },
    [ModificacaoEnum.ESTILHACOS]: { tipo: FISICO, subtipo: SubtipoDanoEnum.PERFURACAO },
};

// A condição que cada modificação aplica. Livro: "Corpo a Corpo", "Explosivos" e "Munições".
export const CONDICAO_MODIFICACAO: Readonly<Partial<Record<ModificacaoEnum, CondicaoEnum>>> = {
    [ModificacaoEnum.SANGRAMENTO]: CondicaoEnum.SANGRAMENTO,
    [ModificacaoEnum.PONTA_OCA]: CondicaoEnum.SANGRAMENTO,
    [ModificacaoEnum.VENENOSA]: CondicaoEnum.ENVENENADO,
    [ModificacaoEnum.TOXICA]: CondicaoEnum.ENVENENADO,
    [ModificacaoEnum.FERVENTE]: CondicaoEnum.EM_CHAMAS,
    [ModificacaoEnum.INCENDIARIA]: CondicaoEnum.EM_CHAMAS,
    [ModificacaoEnum.CAUSTICA]: CondicaoEnum.CORROIDO,
    [ModificacaoEnum.ATORDOANTE]: CondicaoEnum.ATORDOADO,
    [ModificacaoEnum.ATORDOAMENTO]: CondicaoEnum.ATORDOADO,
    [ModificacaoEnum.ELETRIFICADA]: CondicaoEnum.ELETRIFICADO,
    [ModificacaoEnum.CONGELANTE]: CondicaoEnum.ENRIJECIDO,
};

// As que acumulam e causam dano no início do turno do alvo. Livro: "Condições de Dano".
export const CONDICOES_DANO: readonly CondicaoEnum[] = [
    CondicaoEnum.EM_CHAMAS, CondicaoEnum.SANGRAMENTO, CondicaoEnum.ENVENENADO,
    CondicaoEnum.CORROIDO,
];

// O tipo do dano que cada uma causa. Livro: "Condições de Dano".
export const TIPO_CONDICAO_DANO: Readonly<Partial<Record<CondicaoEnum, TipoDanoCompleto>>> = {
    [CondicaoEnum.EM_CHAMAS]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.FOGO },
    [CondicaoEnum.SANGRAMENTO]: { tipo: FISICO },
    [CondicaoEnum.ENVENENADO]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.TOXICO },
    [CondicaoEnum.CORROIDO]: { tipo: QUIMICO, subtipo: SubtipoDanoEnum.ACIDO },
};

export const TURNOS_CONDICAO_DANO = 3;

// Metros até onde o Posicionável é detonado: 30, e mais 5 por empilhamento extra.
// Livro: "Explosivos".
export const DETONACAO = { inicial: 30, porEmpilhamento: 5 } as const;
