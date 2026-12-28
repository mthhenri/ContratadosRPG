import { NOME_ATRIBUTO, TETO_ATRIBUTO, type AtributosDto } from "../atributos";
import { CondicaoEnum, type MaestriaEnum } from "../enums";
import { MAESTRIAS } from "./maestrias.dados";

/** Entrada de `validarMaestria`. */
export interface MaestriaValidarDto {
    readonly maestria: MaestriaEnum;
    /** Pontos do agente, sem as lesões Mortais. */
    readonly atributos: AtributosDto;
}

/** Condições entre as quais o Organismo Teimoso escolhe a imunidade. */
export const CONDICOES_ORGANISMO_TEIMOSO: readonly CondicaoEnum[] = [
    CondicaoEnum.SANGRAMENTO, CondicaoEnum.ENVENENADO, CondicaoEnum.ATORDOADO,
    CondicaoEnum.ELETRIFICADO,
];

/** A Maestria pede 6 pontos no atributo dela. Fonte: docs/core/sistema-v5.0.0.md — "Maestrias". */
export function validarMaestria(
    { maestria, atributos }: MaestriaValidarDto,
): readonly string[] {
    const { nome, atributo } = MAESTRIAS[maestria];
    return atributos[atributo] >= TETO_ATRIBUTO
        ? []
        : [`${nome} pede ${TETO_ATRIBUTO} em ${NOME_ATRIBUTO[atributo]}.`];
}
