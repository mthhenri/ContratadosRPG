import type { ContaDto } from "../comum";
import type { AtributoEnum, MelhoriaNivelEnum } from "../enums";
import type { Atributos } from "./calculador-atributos";

// Nome antigo de `Atributos`. Sai quando ninguém mais o usar.
export type AtributosDto = Atributos;

/** Pontos de atributo que quem veio antes, ou a Base, deu ao agente na criação. */
export interface PontosHerdadosDto {
    /** De quem Saiu da Fundação. */
    readonly treinamento: number;
    /** Do Instrutor de Esquadrão. */
    readonly instrutor: number;
}

/** Uma linha da tabela "Níveis e Melhorias de Agente". */
export interface NivelAgenteDto {
    readonly nivel: number;
    readonly pontosAtributo: number;
    readonly melhoria: MelhoriaNivelEnum;
}

/** Entrada de `contarPontosAtributo`. */
export interface PontosAtributoContarDto {
    readonly atributos: AtributosDto;
    readonly nivel: number;
    /** Quantos pontos a classe ou o arquétipo deu na criação. */
    readonly bonusCriacao: number;
    readonly temMaestria: boolean;
    readonly herdados: PontosHerdadosDto;
}

export interface PontosAtributoDto {
    readonly usados: number;
    /** De onde vem cada ponto que o agente tem para distribuir. */
    readonly previstos: ContaDto;
    readonly acimaDoTeto: readonly AtributoEnum[];
}
