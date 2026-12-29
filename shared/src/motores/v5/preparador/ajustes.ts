import type { NumeroAlvoDto as NumeroAlvo } from "../comum";
import { NumeroAgenteEnum } from "../enums";
import { NUMEROS_POR_ATRIBUTO } from "../ficha";

// O número que um ajuste na mão, ou um bônus da mesa, muda.

/** O código de um ajuste. Há um por número: quem ajusta de novo troca o anterior. */
export function montarIdAjuste({ numero, atributo, tipoDano }: NumeroAlvo): string {
    return [numero, atributo, tipoDano].filter(Boolean).join(":");
}

/**
 * Se o alvo traz o atributo ou o tipo de dano que o número pede, e só ele. Devolve o problema em
 * texto; vazio quando está certo.
 */
export function conferirAlvo({ numero, atributo, tipoDano }: NumeroAlvo): string | null {
    if (NUMEROS_POR_ATRIBUTO.includes(numero) !== (atributo !== undefined)) {
        return `"${numero}" ${atributo ? "não tem" : "precisa de um"} atributo`;
    }

    const pedeTipo = numero === NumeroAgenteEnum.RESISTENCIA_TIPO;

    if (pedeTipo !== (tipoDano !== undefined)) {
        return `"${numero}" ${tipoDano ? "não tem" : "precisa de um"} tipo de dano`;
    }

    return null;
}
