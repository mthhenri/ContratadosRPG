import { AlcanceEnum, CadenciaEnum, CondicaoEnum } from "../enums";

// O que uma base traz, sem o Nível.
export const PONTOS_POR_BASE = 15;

// Bases que cabem num turno.
export const BASES_POR_TURNO = 3;

// Bases do golpe carregado, por turno inteiro carregando.
export const BASES_POR_TURNO_CARREGADO = 4;

// Os dados que um ataque pode ter. Cada um custa metade das faces.
//
// Guia: "Comprando o Dano".
export const DADOS_ATAQUE: readonly number[] = [4, 6, 8, 10, 12, 20];

// Quantos turnos por rodada, e quanto de cada base sobra, em fração.
export interface Cadencia {
    readonly nome: string;
    readonly turnos: number;
    readonly parte: number;
    readonly de: number;
}

// Guia: "Cadência" e "Dano por Cadência".
export const CADENCIAS: Readonly<Record<CadenciaEnum, Cadencia>> = {
    [CadenciaEnum.SINGULAR]: { nome: "Singular", turnos: 1, parte: 1, de: 1 },
    [CadenciaEnum.DUPLA]: { nome: "Dupla", turnos: 2, parte: 2, de: 3 },
    [CadenciaEnum.TRIPLICE]: { nome: "Tríplice", turnos: 3, parte: 1, de: 2 },
    [CadenciaEnum.FRENETICA]: { nome: "Frenética", turnos: 4, parte: 2, de: 5 },
};

// Por quanto se divide o dano de um ataque em área.
//
// Guia: "Ataques em Área".
export const DIVISOR_AREA: Readonly<Record<AlcanceEnum, number>> = {
    [AlcanceEnum.CORPO_A_CORPO]: 2,
    [AlcanceEnum.CURTO]: 2.5,
    [AlcanceEnum.MEDIO]: 3,
    [AlcanceEnum.LONGO]: 3.5,
    [AlcanceEnum.LONGINQUO]: 4,
};

// O que uma condição custa num ataque montado com pontos.
export interface PrecoCondicao {
    // Vazio quando custa o preço do dado dela.
    readonly pontos: number | null;

    // Quantos turnos ela dura.
    readonly turnos: number;

    readonly nuncaEmArea?: boolean;
}

const GRATIS: PrecoCondicao = { pontos: 0, turnos: 1 };
const PELO_DADO: PrecoCondicao = { pontos: null, turnos: 3 };

// As condições que um ataque pode levar. Quem não está aqui ainda não tem preço no Guia.
//
// Guia: "Ataques com Condição".
export const PRECOS_CONDICAO: Readonly<Partial<Record<CondicaoEnum, PrecoCondicao>>> = {
    [CondicaoEnum.ATORDOADO]: GRATIS,
    [CondicaoEnum.ELETRIFICADO]: GRATIS,
    [CondicaoEnum.ENRIJECIDO]: GRATIS,
    [CondicaoEnum.EXPOSTO]: GRATIS,
    [CondicaoEnum.VULNERAVEL]: GRATIS,
    [CondicaoEnum.LENTO]: GRATIS,
    [CondicaoEnum.CAIDO]: GRATIS,
    [CondicaoEnum.CEGO]: GRATIS,
    [CondicaoEnum.ABALADO]: GRATIS,
    [CondicaoEnum.CANSADO]: GRATIS,
    [CondicaoEnum.HESITANTE]: { pontos: 5, turnos: 1 },
    [CondicaoEnum.IMOBILIZADO]: { pontos: 10, turnos: 1, nuncaEmArea: true },
    [CondicaoEnum.SANGRAMENTO]: PELO_DADO,
    [CondicaoEnum.EM_CHAMAS]: PELO_DADO,
    [CondicaoEnum.ENVENENADO]: PELO_DADO,
    [CondicaoEnum.CORROIDO]: PELO_DADO,
};
