import type { MelhoriaNivelEnum } from "../enums";
import { NIVEIS_AGENTE } from "./niveis.dados";

/** Pontos de atributo ganhos do Nível 1 até o Nível dado. */
export function calcularPontosAtributo(nivel: number): number {
    return NIVEIS_AGENTE.slice(1, nivel + 1)
        .reduce((total, linha) => total + linha.pontosAtributo, 0);
}

/** Quantas vezes a melhoria apareceu do Nível 1 até o Nível dado. */
export function contarMelhorias(nivel: number, melhoria: MelhoriaNivelEnum): number {
    return NIVEIS_AGENTE.slice(1, nivel + 1).filter((linha) => linha.melhoria === melhoria).length;
}
