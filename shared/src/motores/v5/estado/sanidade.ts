import { CalculadorSanidade } from "./calculador-sanidade";
import type { MarcaSanidadeDto, SanidadeEfeitoCalcularDto, SanidadeEfeitoDto } from "./estado.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor as marcas, para saber o que os gatilhos presentes tiram. */
export function calcularEfeitoSanidade(dto: SanidadeEfeitoCalcularDto): SanidadeEfeitoDto {
    return new CalculadorSanidade(dto).calcularEfeito();
}

/** Repassa ao motor as marcas, para saber quantos Traumas contam para o limite. */
export function contarTraumasSemTratamento(marcas: readonly MarcaSanidadeDto[]): number {
    return new CalculadorSanidade({ marcas }).contarTraumas();
}
