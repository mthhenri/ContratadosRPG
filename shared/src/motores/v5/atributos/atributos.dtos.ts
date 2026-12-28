import type { AtributoEnum, MelhoriaNivelEnum } from "../enums";

/** Pontos em cada atributo. */
export type AtributosDto = Readonly<Record<AtributoEnum, number>>;

/** Uma linha da tabela "Níveis e Melhorias de Agente". */
export interface NivelAgenteDto {
    readonly nivel: number;
    readonly pontosAtributo: number;
    readonly melhoria: MelhoriaNivelEnum;
}

/** Entrada de `validarAtributosCriacao`. */
export interface AtributosCriacaoValidarDto {
    readonly atributos: AtributosDto;
    /**
     * Pontos que já vêm do arquétipo ou do Experimento, com repetição se caírem no mesmo atributo.
     */
    readonly bonus: readonly AtributoEnum[];
    /** Pontos extras do sucessor (Treinamento ou Instrutor de Esquadrão). */
    readonly pontosExtras?: number;
}

/** Entrada de `validarAtributosNivel`. */
export interface AtributosNivelValidarDto {
    readonly criacao: AtributosDto;
    readonly atributos: AtributosDto;
    readonly nivel: number;
    readonly temMaestria: boolean;
}

/** Entrada de `contarPontosAtributo`. */
export interface PontosAtributoContarDto {
    readonly atributos: AtributosDto;
    readonly nivel: number;
    /** Quantos pontos a classe ou o arquétipo deu na criação. */
    readonly bonusCriacao: number;
    readonly temMaestria: boolean;
}

export interface PontosAtributoDto {
    readonly usados: number;
    readonly previstos: number;
    readonly acimaDoTeto: readonly AtributoEnum[];
}
