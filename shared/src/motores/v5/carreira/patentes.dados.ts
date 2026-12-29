import { LimiteCreditoEnum, PatenteEnum } from "../enums";

// O que uma patente libera para o agente.
export interface Patente {
    readonly patente: PatenteEnum;
    readonly nome: string;

    // O Prestígio em que ela começa.
    readonly prestigioMinimo: number;

    // Até quantos empilhamentos cada modificação pode ter.
    readonly empilhamentos: number;

    // Quantas vagas cada item tem. Cada empilhamento ocupa uma.
    readonly vagas: number;

    // O valor de um salário, em dinheiro.
    readonly salario: number;

    // O padrão de gasto civil que a Fundação cobre.
    readonly limiteCredito: LimiteCreditoEnum;
}

// Da patente mais baixa para a mais alta.
//
// Livro: "Patentes e Limite de Modificações" e "Salário e Limite de Crédito".
export const PATENTES: readonly Patente[] = [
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
