import type { ItemEnum } from "../enums";
import type { Curador, UsoCura } from "./calculador-cura";
import type { Descanso, Recuperacao } from "./calculador-descanso";
import type { ItemCura } from "./cura.dados";
import type { Energetico, Multiplicadores } from "./descanso.dados";
import type { ItemTomado } from "./tomados.dados";

/** Entrada de `calcularCura`. */
export interface CuraCalcularDto extends Curador, UsoCura {
    readonly item: ItemEnum;
}

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type DescansoMultiplicadoresCalcularDto = Descanso;
export type MultiplicadoresDescansoDto = Multiplicadores;
export type RecuperacaoCalcularDto = Recuperacao;
export type EnergeticoDto = Energetico;
export type ItemCuraDto = ItemCura;
export type ItemTomadoDto = ItemTomado;
