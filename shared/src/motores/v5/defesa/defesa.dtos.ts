import type { ParcelaDto } from "../comum";
import type { Golpe, ParteGolpe, Protecao } from "./calculador-dano";

// O nome antigo do formato do motor. Sai quando ninguém mais o usar.
export type GolpeParteDto = Readonly<ParteGolpe>;

/** Entrada de `calcularDanoRecebido`. */
export interface DanoRecebidoCalcularDto extends Golpe, Protecao {}

export interface DanoRecebidoDto {
    readonly total: number;
    /** O que passou de cada tipo. */
    readonly partes: readonly GolpeParteDto[];
    /** A conta na ordem do livro. O que segura mais do que chegou conta só até ali. */
    readonly parcelas: readonly ParcelaDto[];
}
