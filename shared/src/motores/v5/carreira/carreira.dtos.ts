import type { PatenteEnum, SituacaoNovoAgenteEnum } from "../enums";
import type { SaudeAposentado } from "./calculador-aposentadoria";
import type { Missao, PedidoApoio, Recompensa, RespostaPedido } from "./calculador-carreira";
import type { Legado } from "./legados.dados";
import type { DegrauHeranca } from "./novo-agente.dados";

/** Entrada de `avaliarQuedaPatente`. */
export interface QuedaPatenteAvaliarDto {
    readonly prestigio: number;
    /** A patente que o agente tem hoje. */
    readonly patente: PatenteEnum;
    /** Ele já usou a missão da segunda chance. */
    readonly chanceUsada?: boolean;
}

/** Entrada de `calcularRecompensa`. */
export interface RecompensaCalcularDto extends Missao {
    /** Patente antes da missão: a promoção não muda o salário dela. */
    readonly patente: PatenteEnum;
}

/** Entrada de `avaliarPedidoApoio`. */
export interface PedidoApoioAvaliarDto extends PedidoApoio {
    readonly patente: PatenteEnum;
}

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
export type RecompensaDto = Recompensa;
export type PedidoApoioDto = RespostaPedido;
export type DegrauHerancaDto = DegrauHeranca;
export type AposentadoriaAvaliarDto = SaudeAposentado;
export type LegadoDto = Legado;
