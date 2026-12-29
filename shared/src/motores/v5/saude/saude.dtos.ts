import type { ModificadoresDto } from "../comum";
import type { ClasseEnum } from "../enums";
import type { CortesGasto } from "./calculador-energia";

/** Entrada de `calcularVidaMaxima`. */
export interface VidaMaximaCalcularDto extends ModificadoresDto {
    readonly classe: ClasseEnum;
    readonly nivel: number;
    /** Vigor já com as lesões Mortais. */
    readonly vigor: number;
}

/** Entrada de `calcularEnergiaMaxima`. */
export interface EnergiaMaximaCalcularDto extends ModificadoresDto {
    readonly classe: ClasseEnum;
    readonly nivel: number;
    /** Destreza já com as lesões Mortais. */
    readonly destreza: number;
    /** Energia que os fragmentos tiram. */
    readonly custoFragmentos?: number;
}

/** Entrada de `calcularLimiteGasto`. */
export interface LimiteGastoCalcularDto extends ModificadoresDto, CortesGasto {
    readonly nivel: number;
}

/** Entrada de `contarFaixasNegativas`. */
export interface FaixasNegativasContarDto {
    readonly energiaAtual: number;
    readonly nivel: number;
}
