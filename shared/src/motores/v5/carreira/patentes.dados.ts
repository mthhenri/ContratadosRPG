import { LimiteCreditoEnum, PatenteEnum } from "../enums";

/** Uma patente: o Prestígio em que começa, os limites de modificação, o salário e o crédito. */
export interface PatenteDefinicaoDto {
    readonly patente: PatenteEnum;
    readonly nome: string;
    readonly prestigioMinimo: number;
    readonly empilhamentos: number;
    readonly vagas: number;
    readonly salario: number;
    readonly limiteCredito: LimiteCreditoEnum;
}

/**
 * Da patente mais baixa para a mais alta.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Patentes e Limite de Modificações" e "Salário e Limite de
 * Crédito".
 */
export const PATENTES: readonly PatenteDefinicaoDto[] = [
    {
        patente: PatenteEnum.AGENTE, nome: "Agente", prestigioMinimo: 0,
        empilhamentos: 1, vagas: 2, salario: 1000, limiteCredito: LimiteCreditoEnum.BAIXO,
    },
    {
        patente: PatenteEnum.OPERADOR, nome: "Operador", prestigioMinimo: 3,
        empilhamentos: 1, vagas: 4, salario: 1500, limiteCredito: LimiteCreditoEnum.MEDIO,
    },
    {
        patente: PatenteEnum.EXPERIENTE, nome: "Experiente", prestigioMinimo: 6,
        empilhamentos: 1, vagas: 6, salario: 2000, limiteCredito: LimiteCreditoEnum.CONFORTAVEL,
    },
    {
        patente: PatenteEnum.VETERANO, nome: "Veterano", prestigioMinimo: 12,
        empilhamentos: 2, vagas: 6, salario: 2800, limiteCredito: LimiteCreditoEnum.ALTO,
    },
    {
        patente: PatenteEnum.FORCA_TAREFA, nome: "Força Tarefa", prestigioMinimo: 21,
        empilhamentos: 2, vagas: 8, salario: 3600, limiteCredito: LimiteCreditoEnum.ELEVADO,
    },
    {
        patente: PatenteEnum.FORCA_TAREFA_ESPECIAL, nome: "Força Tarefa Especial", prestigioMinimo: 33,
        empilhamentos: 2, vagas: 10, salario: 4200, limiteCredito: LimiteCreditoEnum.PRESTIGIADO,
    },
    {
        patente: PatenteEnum.OPERACOES_ESPECIAIS, nome: "Operações Especiais", prestigioMinimo: 48,
        empilhamentos: 3, vagas: 10, salario: 5000, limiteCredito: LimiteCreditoEnum.EXCLUSIVO,
    },
    {
        patente: PatenteEnum.LIDER_OPERACIONAL, nome: "Líder Operacional", prestigioMinimo: 66,
        empilhamentos: 3, vagas: 12, salario: 6000, limiteCredito: LimiteCreditoEnum.IRRESTRITO,
    },
];

/** Patente de um Prestígio, sem a segunda chance de quem está caindo. */
export function obterPatentePorPrestigio(prestigio: number): PatenteDefinicaoDto {
    const alcancadas = PATENTES.filter(({ prestigioMinimo }) => prestigio >= prestigioMinimo);
    return alcancadas[alcancadas.length - 1] ?? PATENTES[0];
}

/** Dados de uma patente. */
export function obterPatente(patente: PatenteEnum): PatenteDefinicaoDto {
    return PATENTES.find((linha) => linha.patente === patente)!;
}
