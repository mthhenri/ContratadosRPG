import { CalculadorMorrendo, type ResultadoMorrendo } from "./calculador-morrendo";
import type { MorrendoDtCalcularDto, TesteMorrendoAvaliarDto } from "./estado.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a queda, para saber a DT do primeiro teste. */
export function calcularDtInicialMorrendo(dto: MorrendoDtCalcularDto): number {
    return new CalculadorMorrendo(dto).calcularDtInicial();
}

/** Repassa ao motor a DT do primeiro teste, para saber a de um turno. */
export function calcularDtMorrendo(dtInicial: number, turno: number): number {
    return new CalculadorMorrendo({ proximaDt: dtInicial }).calcularDt(turno);
}

/** Repassa ao motor o teste e a DT dele, que aqui já vem pronta e vale como a do 1º turno. */
export function avaliarTesteMorrendo({ dt, ...teste }: TesteMorrendoAvaliarDto): ResultadoMorrendo {
    return new CalculadorMorrendo({ proximaDt: dt }).avaliarTeste(1, teste);
}
