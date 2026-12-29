import type { AtributosDto } from "../atributos";
import type { ModificadoresDto, ParcelaDto } from "../comum";
import type { ReacaoEnum } from "../enums";
import type { Golpe, ParteGolpe, Protecao } from "./calculador-dano";
import type { Resistencias } from "./calculador-defesa";

// Os nomes antigos dos formatos do motor. Saem quando ninguém mais os usar.
export type ResistenciasDto = Resistencias;
export type GolpeParteDto = Readonly<ParteGolpe>;

/** Entrada de `calcularDefesa`. */
export interface DefesaCalcularDto extends ModificadoresDto {
    readonly nivel: number;
}

/** Entrada de `calcularReacao`. */
export interface ReacaoCalcularDto extends DefesaCalcularDto {
    readonly reacao: ReacaoEnum;
    /** Atributos já com as lesões Mortais. */
    readonly atributos: AtributosDto;
}

/** Entrada de `calcularDanoRecebido`. */
export interface DanoRecebidoCalcularDto extends Golpe, Protecao {}

export interface DanoRecebidoDto {
    readonly total: number;
    /** O que passou de cada tipo. */
    readonly partes: readonly GolpeParteDto[];
    /** A conta na ordem do livro. O que segura mais do que chegou conta só até ali. */
    readonly parcelas: readonly ParcelaDto[];
}
