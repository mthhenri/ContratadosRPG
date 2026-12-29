import type { AtributosDto } from "../atributos";
import type { ModificadoresDto } from "../comum";
import type { AtributoEnum } from "../enums";
import type { EntradaPercepcao, Percepcao } from "./calculador-testes";
import type { EntradaLeitura, RolagemTeste, TesteLido } from "./leitura-teste";

// Os nomes antigos dos formatos do motor. Saem quando ninguém mais os usar.
export type RolagemTesteDto = RolagemTeste;
export type TesteLerDto = EntradaLeitura;
export type TesteLidoDto = TesteLido;
export type PercepcaoDto = Percepcao;

/** Entrada de `calcularDadosTeste` e de `calcularValorTeste`. */
export interface TesteCalcularDto extends ModificadoresDto {
    readonly atributo: AtributoEnum;
    /** Atributos já com as lesões Mortais. */
    readonly atributos: AtributosDto;
    readonly nivel: number;
}

/** Entrada de `calcularDtAtributo`. */
export type DtAtributoCalcularDto = TesteCalcularDto;

/** Entrada de `calcularDtPersonagem`. */
export interface DtPersonagemCalcularDto extends ModificadoresDto {
    readonly nivel: number;
}

/** Entrada de `calcularDadosIniciativa` e de `calcularValorIniciativa`. */
export interface IniciativaCalcularDto extends ModificadoresDto {
    readonly destreza: number;
}

/** Quem entra na ordem da rodada, com os dados já rolados e somados. */
export interface IniciativaParticipanteDto {
    readonly id: string;
    readonly destreza: number;
    readonly resultado: number;
    readonly ehJogador: boolean;
}

/** Entrada de `calcularDeslocamento`. */
export interface DeslocamentoCalcularDto extends ModificadoresDto {
    readonly destreza: number;
    /** Lento corta o deslocamento pela metade. */
    readonly lento?: boolean;
    /** Furtivo, sem a habilidade Passos Furtivos: também corta pela metade. */
    readonly furtivo?: boolean;
}

/** Entrada de `calcularPercepcao`. */
export interface PercepcaoCalcularDto extends EntradaPercepcao {
    readonly sentidos: number;
}
