import { repetirAtributo } from "../atributos";
import { BaseAgente } from "../comum";
import { CalculadorHabilidade, type NumeroHabilidade } from "./calculador-habilidade";
import { calcularDtArremesso } from "./experimentos";
import type {
    CustoHabilidadeCalcularDto, DtArremessoBrutalCalcularDto, NumerosHabilidadeCalcularDto,
} from "./habilidades.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os atributos, para saber quanto a habilidade custa. O Nível não entra. */
export function calcularCustoHabilidade(
    { habilidade, atributos, ...entrada }: CustoHabilidadeCalcularDto,
): number {
    const motor = new CalculadorHabilidade(new BaseAgente(0, atributos));

    return motor.calcularCusto(habilidade, entrada);
}

/** Repassa ao motor o Intelecto, para saber se o Sempre Preparado alcança o item. */
export function podeSacarSemprePreparado(pesoItem: number, intelecto: number): boolean {
    const agente = new BaseAgente(0, repetirAtributo(intelecto));

    return new CalculadorHabilidade(agente).podeSacarPreparado(pesoItem);
}

/** Repassa ao motor o agente, para saber os números ao lado da habilidade. */
export function calcularNumerosHabilidade(
    dto: NumerosHabilidadeCalcularDto,
): readonly NumeroHabilidade[] {
    const { atributos, atributoAtaque, ajustes, bonus, habilidade, nivel } = dto;
    const agente = new BaseAgente(nivel, atributos, { bonus, ajustes });

    return new CalculadorHabilidade(agente).listarNumeros(habilidade, atributoAtaque);
}

/** Repassa a DT de Força e os portes do alvo. */
export function calcularDtArremessoBrutal(
    { dtForca, portesAcima }: DtArremessoBrutalCalcularDto,
): number {
    return calcularDtArremesso(dtForca, portesAcima);
}
