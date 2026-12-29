import type { ItemEnum } from "../enums";
import type { Curador, UsoCura } from "./calculador-cura";
import type { Descanso } from "./calculador-descanso";
import type { Multiplicadores } from "./descanso.dados";

/** Entrada de `calcularCura`. */
export interface CuraCalcularDto extends Curador, UsoCura {
    readonly item: ItemEnum;
}

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type DescansoMultiplicadoresCalcularDto = Descanso;
export type MultiplicadoresDescansoDto = Multiplicadores;
