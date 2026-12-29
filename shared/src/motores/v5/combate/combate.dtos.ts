import type { FormulaDto } from "../comum";
import type { CondicaoCombate, CondicaoLida } from "./condicoes-combate";
import type { Rerolagem } from "./rerolagem";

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

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type IniciativaRerolarDto = Rerolagem;
export type CondicaoEmCombateDto = CondicaoCombate;
export type CondicaoEmCombateMontarDto = CondicaoLida;
