import type { AtributosDto } from "../atributos";
import type { ModificadoresDto } from "../comum";
import type { ItemEnum } from "../enums";
import type { Curador, UsoCura } from "./calculador-cura";
import type { Descanso, Recuperacao, UnidadesDescanso } from "./calculador-descanso";
import type { ItemCura } from "./cura.dados";
import type { Energetico, Multiplicadores } from "./descanso.dados";
import type { ItemTomado } from "./tomados.dados";

/** Entrada de `calcularUnidadesDescanso`. */
export interface UnidadesDescansoCalcularDto extends ModificadoresDto {
    readonly nivel: number;
    /** Vigor já com as lesões Mortais. */
    readonly vigor: number;
}

/** Entrada de `calcularCura`. */
export interface CuraCalcularDto extends Curador, UsoCura {
    readonly item: ItemEnum;
}

/** Entrada de `listarBonusItensAtivos`. */
export interface BonusItensAtivosListarDto {
    /** Itens com o efeito em vigor. */
    readonly itens: readonly ItemEnum[];
    readonly nivel: number;
    /** Atributos de quem recebeu o item. */
    readonly atributos: AtributosDto;
    /** A Carga Vital acabou, e o fim da cena seguinte ainda não chegou. */
    readonly posCargaVital?: boolean;
}

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type UnidadesDescansoDto = UnidadesDescanso;
export type DescansoMultiplicadoresCalcularDto = Descanso;
export type MultiplicadoresDescansoDto = Multiplicadores;
export type RecuperacaoCalcularDto = Recuperacao;
export type EnergeticoDto = Energetico;
export type ItemCuraDto = ItemCura;
export type ItemTomadoDto = ItemTomado;
