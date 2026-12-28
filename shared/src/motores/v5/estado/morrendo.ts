import { GrauLesaoEnum } from "../enums";
import type { MorrendoDtCalcularDto, TesteMorrendoAvaliarDto } from "./estado.dtos";

const DT_PRIMEIRO_TESTE = 5;
const DT_POR_TURNO = 5;
const DT_POR_LESAO: Readonly<Record<GrauLesaoEnum, number>> = {
    [GrauLesaoEnum.LEVE]: 5,
    [GrauLesaoEnum.GRAVE]: 10,
    [GrauLesaoEnum.MORTAL]: 15,
};

/**
 * DT do primeiro teste de Morrendo: 5, mais a lesão do golpe que derrubou. Quem cai de novo na
 * mesma cena parte da DT em que parou.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Zerando a Vida e Morrendo".
 */
export function calcularDtInicialMorrendo({ lesao, proximaDt }: MorrendoDtCalcularDto): number {
    return (proximaDt ?? DT_PRIMEIRO_TESTE) + (lesao ? DT_POR_LESAO[lesao] : 0);
}

/** DT de um turno em Morrendo, contado a partir de 1. O teste extra por dano usa a mesma DT. */
export function calcularDtMorrendo(dtInicial: number, turno: number): number {
    return dtInicial + DT_POR_TURNO * (turno - 1);
}

/**
 * Resultado de um teste de Morrendo. O crítico só acorda quem também alcançou a DT: abaixo dela, o
 * agente morre mesmo com um 20 (autor, 28/12/2026).
 */
export function avaliarTesteMorrendo(
    { total, critico, dt }: TesteMorrendoAvaliarDto,
): "ACORDA" | "RESISTE" | "MORRE" {
    if (total < dt) return "MORRE";
    return critico ? "ACORDA" : "RESISTE";
}
