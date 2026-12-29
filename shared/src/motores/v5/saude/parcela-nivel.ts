import type { ParcelaDto as Parcela } from "../comum";

/** O que o agente ganha em cada Nível, já multiplicado pelos Níveis que ele tem. */
export function montarParcelaNivel(origem: string, nivel: number, ganho: number): Parcela {
    return { origem, valor: nivel * ganho, detalhe: `${nivel} Níveis × ${ganho}` };
}
