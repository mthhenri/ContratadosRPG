import { MelhoriaNivelEnum } from "../enums";
import type { NivelAgenteDto } from "./atributos.dtos";

const {
    INICIAL, CLASSE_OU_ARQUETIPO: CLASSE, GERAL, OUTRA_CLASSE_OU_ARQUETIPO: OUTRA, FORTIFICACAO,
} = MelhoriaNivelEnum;

export const NIVEL_MAXIMO = 20;

const MELHORIAS: readonly MelhoriaNivelEnum[] = [
    INICIAL,
    CLASSE, GERAL, CLASSE, GERAL, OUTRA,
    CLASSE, FORTIFICACAO, GERAL, CLASSE, OUTRA,
    CLASSE, GERAL, CLASSE, FORTIFICACAO, OUTRA,
    GERAL, CLASSE, GERAL, CLASSE, OUTRA,
];

/**
 * Tabela de Níveis: 1 ponto de atributo nos ímpares e 2 nos pares, e uma melhoria em cada Nível.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Níveis e Melhorias de Agente".
 */
export const NIVEIS_AGENTE: readonly NivelAgenteDto[] = MELHORIAS.map((melhoria, nivel) => ({
    nivel,
    pontosAtributo: nivel === 0 ? 0 : nivel % 2 === 1 ? 1 : 2,
    melhoria,
}));
