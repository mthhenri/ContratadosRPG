import type { ModificadoresDto } from "../comum";
import type { AtributoEnum, GrauLesaoEnum, TipoProteseEnum } from "../enums";
import type { CondicaoVigente, EntradaCondicoes, Restricoes } from "./calculador-condicoes";
import type { EfeitoLesao, Lesao, Protese } from "./calculador-lesoes";
import type { Queda, TesteMorrendo } from "./calculador-morrendo";
import type { EfeitoSanidade, EntradaSanidade, MarcaSanidade } from "./calculador-sanidade";

// Os nomes antigos dos formatos dos motores. Saem quando ninguém mais os usar.
export type ProteseDto = Protese;
export type LesaoDto = Lesao;
export type EfeitoLesaoDto = EfeitoLesao;
export type CondicaoVigenteDto = CondicaoVigente;
export type CondicoesAgenteDto = EntradaCondicoes;
export type RestricoesDto = Restricoes;
export type MarcaSanidadeDto = MarcaSanidade;
export type SanidadeEfeitoCalcularDto = EntradaSanidade;
export type SanidadeEfeitoDto = EfeitoSanidade;
export type MorrendoDtCalcularDto = Queda;

/** Entrada de `calcularLesaoGolpe`. */
export interface LesaoGolpeCalcularDto {
    /** Dano que passou das resistências. */
    readonly dano: number;
    /** A Vida máxima no momento do golpe. */
    readonly vidaMaxima: number;
}

/** Entrada de `calcularAtributo`. */
export interface AtributoCalcularDto extends ModificadoresDto {
    readonly atributo: AtributoEnum;
    /** Pontos do agente, sem lesões nem ajuste. */
    readonly pontos: number;
    readonly lesoes: readonly LesaoDto[];
}

/** Entrada de `calcularCustoProtese`. */
export interface ProteseCustoCalcularDto {
    readonly grau: GrauLesaoEnum;
    readonly tipo: TipoProteseEnum;
    /** Nível do Cirurgião Privado. */
    readonly nivelCirurgiao?: number;
}

/** Entrada de `calcularLimiteTraumas`. */
export interface LimiteTraumasCalcularDto extends ModificadoresDto {
    readonly vontade: number;
    readonly ehExperimento?: boolean;
}

/** Entrada de `avaliarTesteMorrendo`. */
export interface TesteMorrendoAvaliarDto extends TesteMorrendo {
    readonly dt: number;
}
