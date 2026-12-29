import { repetirAtributo } from "../atributos";
import { BaseAgente } from "../comum";
import { ClasseEnum } from "../enums";
import { CalculadorEnergia } from "./calculador-energia";
import type { FaixasNegativasContarDto } from "./saude.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Monta o motor de Energia para as contas que só leem o Nível: a classe não muda nenhuma delas. */
function criarMotorNivel(nivel: number): CalculadorEnergia {
    return new CalculadorEnergia(
        new BaseAgente(nivel, repetirAtributo(0)), ClasseEnum.COMBATENTE,
    );
}

/** Repassa ao motor o Nível, para saber o piso da Energia máxima. */
export function calcularPisoEnergia(nivel: number): number {
    return criarMotorNivel(nivel).calcularPiso();
}

/** Repassa ao motor o Nível e a Energia, para saber quantas faixas negativas o agente completou. */
export function contarFaixasNegativas({ energiaAtual, nivel }: FaixasNegativasContarDto): number {
    return criarMotorNivel(nivel).contarFaixasNegativas(energiaAtual);
}
