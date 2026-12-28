import type { ModificadoresDto } from "../comum";
import type { ClasseEnum } from "../enums";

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
export interface LimiteGastoCalcularDto extends ModificadoresDto {
    readonly nivel: number;
    /** Maior corte entre os Medos e Traumas com o gatilho presente (número positivo). */
    readonly corteSanidade?: number;
    /** Quantas penalidades Ofegante a Energia negativa deu. */
    readonly ofegantes?: number;
}

/** Entrada de `estaMachucado`. */
export interface MachucadoAvaliarDto {
    readonly vidaAtual: number;
    readonly vidaMaxima: number;
}

/** Entrada de `contarFaixasNegativas`. */
export interface FaixasNegativasContarDto {
    readonly energiaAtual: number;
    readonly nivel: number;
}
