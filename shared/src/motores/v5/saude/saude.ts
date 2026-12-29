import { repetirAtributo } from "../atributos";
import { BaseAgente, type ContaDto } from "../comum";
import { ClasseEnum } from "../enums";
import { CalculadorEnergia } from "./calculador-energia";
import { CalculadorVida } from "./calculador-vida";
import type {
    EnergiaMaximaCalcularDto, FaixasNegativasContarDto, LimiteGastoCalcularDto,
    VidaMaximaCalcularDto,
} from "./saude.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Monta o motor de Energia para as contas que só leem o Nível: a classe não muda nenhuma delas. */
function criarMotorNivel(nivel: number): CalculadorEnergia {
    return new CalculadorEnergia(
        new BaseAgente(nivel, repetirAtributo(0)), ClasseEnum.COMBATENTE,
    );
}

/** Repassa ao motor o Vigor, a classe e o Nível, para saber a Vida máxima. */
export function calcularVidaMaxima(dto: VidaMaximaCalcularDto): ContaDto {
    const { nivel, classe, vigor, bonus, ajustes } = dto;
    const agente = new BaseAgente(nivel, repetirAtributo(vigor), { bonus, ajustes });

    return new CalculadorVida(agente, classe).calcularMaxima();
}

/** Repassa ao motor a Destreza, a classe e o Nível, para saber a Energia máxima. */
export function calcularEnergiaMaxima(dto: EnergiaMaximaCalcularDto): ContaDto {
    const { nivel, classe, destreza, custoFragmentos, bonus, ajustes } = dto;
    const agente = new BaseAgente(nivel, repetirAtributo(destreza), { bonus, ajustes });

    return new CalculadorEnergia(agente, classe).calcularMaxima(custoFragmentos);
}

/** Repassa ao motor o agente, para saber a Energia sem descontar os Fragmentos. */
export function calcularEnergiaSemFragmentos(
    { nivel, classe, destreza }: EnergiaMaximaCalcularDto,
): number {
    const agente = new BaseAgente(nivel, repetirAtributo(destreza));

    return new CalculadorEnergia(agente, classe).calcularSemFragmentos();
}

/** Repassa ao motor o Nível, para saber o piso da Energia máxima. */
export function calcularPisoEnergia(nivel: number): number {
    return criarMotorNivel(nivel).calcularPiso();
}

/** Repassa ao motor o Nível, os bônus e os cortes, para saber o limite de gasto. */
export function calcularLimiteGasto(dto: LimiteGastoCalcularDto): ContaDto {
    const { nivel, corteSanidade, ofegantes, bonus, ajustes } = dto;
    const agente = new BaseAgente(nivel, repetirAtributo(0), { bonus, ajustes });

    // O limite de gasto é igual em todas as classes.
    return new CalculadorEnergia(agente, ClasseEnum.COMBATENTE)
        .calcularLimiteGasto({ corteSanidade, ofegantes });
}

/** Repassa ao motor o Nível, para saber o tamanho de uma faixa de Energia negativa. */
export function calcularFaixaEnergiaNegativa(nivel: number): number {
    return criarMotorNivel(nivel).calcularFaixaNegativa();
}

/** Repassa ao motor o Nível e a Energia, para saber quantas faixas negativas o agente completou. */
export function contarFaixasNegativas({ energiaAtual, nivel }: FaixasNegativasContarDto): number {
    return criarMotorNivel(nivel).contarFaixasNegativas(energiaAtual);
}
