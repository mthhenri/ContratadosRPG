import { repetirAtributo } from "../atributos/atributos";
import { BaseAgente, type BonusDto, type ContaDto } from "../comum";
import { CalculadorSanidade } from "./calculador-sanidade";
import type {
    LimiteTraumasCalcularDto, MarcaSanidadeDto, SanidadeEfeitoCalcularDto, SanidadeEfeitoDto,
} from "./estado.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor as marcas, para saber o que os gatilhos presentes tiram. */
export function calcularEfeitoSanidade(dto: SanidadeEfeitoCalcularDto): SanidadeEfeitoDto {
    return new CalculadorSanidade(dto).calcularEfeito();
}

/** Repassa ao motor as marcas, para saber os dados perdidos em cada teste. */
export function listarBonusSanidade(dto: SanidadeEfeitoCalcularDto): readonly BonusDto[] {
    return new CalculadorSanidade(dto).listarBonus();
}

/** Repassa ao motor a Vontade, para saber quantos Traumas o agente suporta. */
export function calcularLimiteTraumas(
    { vontade, ehExperimento, bonus, ajustes }: LimiteTraumasCalcularDto,
): ContaDto {
    const agente = new BaseAgente(0, repetirAtributo(vontade), { bonus, ajustes });

    return new CalculadorSanidade({ marcas: [], ehExperimento }).calcularLimiteTraumas(agente);
}

/** Repassa ao motor as marcas, para saber quantos Traumas contam para o limite. */
export function contarTraumasSemTratamento(marcas: readonly MarcaSanidadeDto[]): number {
    return new CalculadorSanidade({ marcas }).contarTraumas();
}
