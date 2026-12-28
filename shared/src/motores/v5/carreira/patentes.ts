import { LimiteCreditoEnum, type PatenteEnum } from "../enums";
import type { QuedaPatenteAvaliarDto } from "./carreira.dtos";
import { obterPatente, obterPatentePorPrestigio, PATENTES } from "./patentes.dados";

/** Posição de uma patente, a partir de 0. */
export function obterOrdemPatente(patente: PatenteEnum): number {
    return PATENTES.findIndex((linha) => linha.patente === patente);
}

/**
 * Patente que vale para um agente e se ele está na segunda chance: quem cai abaixo do Prestígio da
 * sua patente a mantém por mais uma missão.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Caindo de Patente".
 */
export function avaliarQuedaPatente(
    { prestigio, patente, chanceUsada }: QuedaPatenteAvaliarDto,
): { readonly patente: PatenteEnum; readonly segundaChance: boolean } {
    const nova = obterPatentePorPrestigio(prestigio).patente;
    const caiu = obterOrdemPatente(nova) < obterOrdemPatente(patente);
    const segundaChance = caiu && !chanceUsada;
    return { patente: segundaChance ? patente : nova, segundaChance };
}

/**
 * Se o Limite de Crédito da patente cobre um gasto daquela faixa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Salário e Limite de Crédito".
 */
export function cobreGastoCivil(patente: PatenteEnum, faixa: LimiteCreditoEnum): boolean {
    const faixas = Object.values(LimiteCreditoEnum);
    return faixas.indexOf(obterPatente(patente).limiteCredito) >= faixas.indexOf(faixa);
}
