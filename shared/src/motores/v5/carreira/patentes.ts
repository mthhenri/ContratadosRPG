import { LimiteCreditoEnum, type PatenteEnum } from "../enums";
import type { QuedaPatenteAvaliarDto } from "./carreira.dtos";
import { PATENTES, type Patente } from "./patentes.dados";

/** O que uma patente libera: empilhamentos, vagas, salário e crédito. */
export function obterPatente(patente: PatenteEnum): Patente {
    return PATENTES.find((linha) => linha.patente === patente)!;
}

/** O lugar dela na tabela, a partir de 0. Serve para dizer qual de duas é a mais alta. */
export function obterOrdemPatente(patente: PatenteEnum): number {
    return PATENTES.findIndex((linha) => linha.patente === patente);
}

/**
 * A patente de um Prestígio: a mais alta que ele alcança. Abaixo de 0, segue Agente. Não olha a
 * segunda chance de quem está caindo.
 */
export function obterPatentePorPrestigio(prestigio: number): Patente {
    const alcancadas = PATENTES.filter(({ prestigioMinimo }) => prestigio >= prestigioMinimo);

    return alcancadas.at(-1) ?? PATENTES[0];
}

// Daqui para baixo, o que espera o motor de Carreira.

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
