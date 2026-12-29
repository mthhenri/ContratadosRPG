import { ordenarRodada } from "../combate/ordem-rodada";
import type { IniciativaParticipanteDto } from "./testes.dtos";

// O que uma modificação de condição soma na DT, por empilhamento. Livro: "DTs de Atributos".
const DT_POR_EMPILHAMENTO = [0, 2, 5];

/** Nada na compra, +2 no 2º empilhamento e +5 no 3º. */
export function obterBonusDtEmpilhamento(empilhamentos: number): number {
    const bonus = DT_POR_EMPILHAMENTO[empilhamentos - 1];

    if (bonus === undefined) throw new RangeError(`Empilhamento inválido: ${empilhamentos}`);

    return bonus;
}

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor quem está na rodada, para saber a ordem. */
export function ordenarIniciativa(
    participantes: readonly IniciativaParticipanteDto[],
): readonly IniciativaParticipanteDto[] {
    return ordenarRodada(participantes);
}
