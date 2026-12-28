import type { AtributosDto } from "../atributos";
import type { ModificadoresDto } from "../comum";
import type { AlcanceEnum, AtributoEnum, CriterioRolagemEnum } from "../enums";

/** Os D20 de um teste: quantos rolar e qual deles vale. */
export interface RolagemTesteDto {
    readonly quantidade: number;
    readonly criterio: CriterioRolagemEnum;
}

/** Entrada de `lerTeste`: um teste já rolado. */
export interface TesteLerDto {
    readonly rolados: readonly number[];
    readonly criterio: CriterioRolagemEnum;
    readonly valorFixo: number;
    /** Margem de crítico; 1 é só o 20. */
    readonly margemCritico?: number;
}

export interface TesteLidoDto {
    /** O dado que vale. */
    readonly dado: number;
    readonly critico: boolean;
    readonly total: number;
}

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
export interface PercepcaoCalcularDto {
    readonly sentidos: number;
    readonly breu?: boolean;
    /** Escuridão, Cego ou qualquer outra coisa que anule a visão. */
    readonly semVisao?: boolean;
    /** Surdo. */
    readonly semAudicao?: boolean;
    /** Maestria Ver Sem Olhos: até alcance curto, nada disso o impede de perceber. */
    readonly verSemOlhos?: boolean;
}

/** Até onde o agente percebe por cada sentido; `null` quando o sentido está anulado. */
export interface PercepcaoDto {
    readonly visao: AlcanceEnum | null;
    readonly audicao: AlcanceEnum | null;
    /** O maior dos dois; sem os dois, só o que encosta no agente. */
    readonly area: AlcanceEnum;
}
