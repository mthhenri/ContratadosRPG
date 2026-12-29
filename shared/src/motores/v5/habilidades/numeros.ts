import { BaseAgente } from "../comum";
import { CalculadorHabilidade, type NumeroHabilidade } from "./calculador-habilidade";
import type { CustoHabilidadeCalcularDto, NumerosHabilidadeCalcularDto } from "./habilidades.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os atributos, para saber quanto a habilidade custa. O Nível não entra. */
export function calcularCustoHabilidade(
    { habilidade, atributos, ...entrada }: CustoHabilidadeCalcularDto,
): number {
    const motor = new CalculadorHabilidade(new BaseAgente(0, atributos));

    return motor.calcularCusto(habilidade, entrada);
}

/** Repassa ao motor o agente, para saber os números ao lado da habilidade. */
export function calcularNumerosHabilidade(
    dto: NumerosHabilidadeCalcularDto,
): readonly NumeroHabilidade[] {
    const { atributos, atributoAtaque, ajustes, bonus, habilidade, nivel } = dto;
    const agente = new BaseAgente(nivel, atributos, { bonus, ajustes });

    return new CalculadorHabilidade(agente).listarNumeros(habilidade, atributoAtaque);
}
