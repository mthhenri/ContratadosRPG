import type { SituacaoNovoAgenteEnum } from "../enums";
import type { Legado } from "./legados.dados";
import type { DegrauHeranca } from "./novo-agente.dados";

/** Entrada de `calcularPrestigioNovoAgente`. */
export interface PrestigioNovoAgenteCalcularDto {
    /** Prestígio de cada membro, sem quem está saindo. */
    readonly prestigios: readonly number[];
    readonly situacao: SituacaoNovoAgenteEnum;
    readonly ehExperimento?: boolean;
}

/** Entrada de `calcularBonusMonetario`. */
export interface BonusMonetarioCalcularDto {
    readonly nivel: number;
    readonly prestigio: number;
}

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type DegrauHerancaDto = DegrauHeranca;
export type LegadoDto = Legado;
