import type { AtributosDto } from "../atributos";
import type { ContaDto, ModificadoresDto, ParcelaDto } from "../comum";
import type { ReacaoEnum, TipoDanoEnum } from "../enums";

/** Entrada de `calcularDefesa`. */
export interface DefesaCalcularDto extends ModificadoresDto {
    readonly nivel: number;
}

/** Entrada de `calcularReacao`. */
export interface ReacaoCalcularDto extends DefesaCalcularDto {
    readonly reacao: ReacaoEnum;
    /** Atributos já com as lesões Mortais. */
    readonly atributos: AtributosDto;
}

/** Resistências do agente. A resistência a dano vale contra tudo, menos Mental. */
export interface ResistenciasDto {
    readonly dano: ContaDto;
    readonly tipos: Readonly<Record<TipoDanoEnum, ContaDto>>;
}

/** Uma parte de um golpe. Sem `tipo`, é dano sem tipo, e só a resistência a dano o reduz. */
export interface GolpeParteDto {
    readonly dano: number;
    readonly tipo?: TipoDanoEnum;
}

/** Entrada de `calcularDanoRecebido`. */
export interface DanoRecebidoCalcularDto {
    /** Um golpe com dois tipos tem duas partes. */
    readonly partes: readonly GolpeParteDto[];
    readonly resistenciaDano: number;
    readonly resistencias: Readonly<Partial<Record<TipoDanoEnum, number>>>;
    readonly fraquezas?: Readonly<Partial<Record<TipoDanoEnum, number>>>;
    /** Quanto o ataque ignora da resistência ao tipo (Perfurante, Lacerante, Tiro Limpo). */
    readonly resistenciaIgnorada?: number;
    /** Quantas fontes cortam pela metade: Reflexo, Resistente ou o teste contra um explosivo. */
    readonly metades?: number;
    /** Reduções fixas do golpe, como Couro Grosso e Evasão. */
    readonly reducoes?: number;
}

export interface DanoRecebidoDto {
    readonly total: number;
    /** O que passou de cada tipo. */
    readonly partes: readonly GolpeParteDto[];
    /** A conta na ordem do livro. O que segura mais do que chegou conta só até ali. */
    readonly parcelas: readonly ParcelaDto[];
}
