import type { NumeroAlvoDto } from "../comum";
import { NumeroAgenteEnum } from "../enums";

const POR_ATRIBUTO: ReadonlySet<NumeroAgenteEnum> = new Set([
    NumeroAgenteEnum.ATRIBUTO, NumeroAgenteEnum.DADOS_TESTE,
    NumeroAgenteEnum.VALOR_TESTE, NumeroAgenteEnum.DT_ATRIBUTO,
]);

/** Código do ajuste de um número: há um por número, e quem ajusta de novo troca o anterior. */
export function montarIdAjuste({ numero, atributo, tipoDano }: NumeroAlvoDto): string {
    return [numero, atributo, tipoDano].filter(Boolean).join(":");
}

/** Confere se o alvo traz o atributo ou o tipo que o número pede, e só ele. */
export function validarAlvo({ numero, atributo, tipoDano }: NumeroAlvoDto): string | null {
    if (POR_ATRIBUTO.has(numero) !== (atributo !== undefined)) {
        return `"${numero}" ${atributo ? "não tem" : "precisa de um"} atributo`;
    }
    if ((numero === NumeroAgenteEnum.RESISTENCIA_TIPO) !== (tipoDano !== undefined)) {
        return `"${numero}" ${tipoDano ? "não tem" : "precisa de um"} tipo de dano`;
    }
    return null;
}
