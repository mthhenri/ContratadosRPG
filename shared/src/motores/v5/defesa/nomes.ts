import { TipoDanoEnum } from "../enums";

export const NOME_TIPO_DANO: Readonly<Record<TipoDanoEnum, string>> = {
    [TipoDanoEnum.FISICO]: "Físico",
    [TipoDanoEnum.BALISTICO]: "Balístico",
    [TipoDanoEnum.EXPLOSAO]: "Explosão",
    [TipoDanoEnum.QUIMICO]: "Químico",
    [TipoDanoEnum.MENTAL]: "Mental",
};

/** Como o livro fala de uma resistência ou Fraqueza: "a Físico", mas "Mental". */
export function nomearContraTipo(nome: string, tipo: TipoDanoEnum): string {
    return tipo === TipoDanoEnum.MENTAL ? `${nome} Mental` : `${nome} a ${NOME_TIPO_DANO[tipo]}`;
}
