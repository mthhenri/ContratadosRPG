import type { SituacaoNovoAgenteEnum } from "../enums";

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
