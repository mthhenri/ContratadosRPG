import type { CondicaoEnum } from "../enums";
import type { FormulaDto } from "../comum";
import type { AgenteCondicaoDto } from "../gravacao";
import type { FormulaRoladaDto } from "../rolagem";

/** O que um inimigo avulso precisa para agir na ordem, até a M17 trazer as criaturas. */
export interface AvulsoIniciativaDto {
    readonly destreza: number;
    readonly sentidos: number;
}

/** A Iniciativa de um avulso: o que rola e quantos dados ele pode rolar de novo. */
export interface AvulsoIniciativaCalculadaDto {
    readonly formula: FormulaDto;
    readonly rerolagens: number;
}

/** Entrada de `rerolarIniciativa`. */
export interface IniciativaRerolarDto {
    readonly rolada: FormulaRoladaDto;
    /** A posição de cada dado escolhido. */
    readonly escolhidos: readonly number[];
    /** Quantos dados podem ser rolados de novo. */
    readonly rerolagens: number;
}

/** Uma condição como o combate a mostra, seja da ficha de um agente ou de um avulso. */
export interface CondicaoEmCombateDto {
    readonly nome: string;
    readonly condicao: CondicaoEnum;
    /** Fins de turno que faltam; `null` é até alguém tirar. */
    readonly rodadasRestantes: number | null;
    readonly perdeTurno: boolean;
    readonly acumulos?: number;
    readonly faces?: number;
}

export type CondicaoEmCombateMontarDto =
    Pick<AgenteCondicaoDto, "condicao" | "turnos" | "acumulos" | "faces">;
