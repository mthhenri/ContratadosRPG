import type { FormulaDto } from "../comum";
import type { CriterioRolagemEnum } from "../enums";
import type { TesteLidoDto } from "../testes";

/** Quem dá o resultado de um dado: o `sortearDado` no jogo, uma lista pronta nos testes. */
export type SorteioDado = (faces: number) => number;

/** Entrada de `rolarTeste`. */
export interface TesteRolarDto {
    /** Dados do teste, que podem ser 0 ou menos. */
    readonly dados: number;
    readonly valorFixo: number;
    /** Margem de crítico; 1 é só o 20. */
    readonly margemCritico?: number;
}

/** Um teste rolado, com o que é preciso para mexer nele depois. */
export interface TesteRoladoDto extends TesteRolarDto, TesteLidoDto {
    readonly rolados: readonly number[];
    readonly criterio: CriterioRolagemEnum;
}

export interface DadoRoladoDto {
    readonly faces: number;
    readonly valor: number;
    /** Já foi trocado por um novo resultado. */
    readonly rerolado?: boolean;
}

/** Um dano ou uma cura que já saiu. */
export interface FormulaRoladaDto {
    readonly dados: readonly DadoRoladoDto[];
    readonly fixo: number;
    readonly total: number;
    /** Crítico: os dados saíram no máximo, sem rolar. */
    readonly maximizada?: boolean;
}

/** Entrada de `rolarFormula`. */
export interface FormulaRolarDto {
    readonly formula: FormulaDto;
    /** Crítico. */
    readonly maximizar?: boolean;
}
