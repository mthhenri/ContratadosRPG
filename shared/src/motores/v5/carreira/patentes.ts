import type { PatenteEnum } from "../enums";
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
