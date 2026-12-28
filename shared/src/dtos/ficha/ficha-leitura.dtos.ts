import type { FichaLeituraParteEnum } from "../../enums";

/**
 * Uma ficha da 4.1.4 já em texto, para ser lida ao lado da cópia dela no Contratados 5 (m14-03). O
 * site novo não conhece as contas nem os catálogos da 4.1.4: tudo aqui chega pronto para mostrar.
 */
export interface FichaLeituraDto {
    readonly id: number;
    readonly nome: string;
    readonly partes: readonly FichaLeituraParteDto[];
}

export interface FichaLeituraParteDto {
    readonly parte: FichaLeituraParteEnum;
    /** Só as que têm algo a mostrar. */
    readonly secoes: readonly FichaLeituraSecaoDto[];
}

export interface FichaLeituraSecaoDto {
    readonly titulo: string;
    readonly numeros: readonly FichaLeituraNumeroDto[];
    readonly itens: readonly FichaLeituraItemDto[];
    readonly texto: string;
}

export interface FichaLeituraNumeroDto {
    readonly nome: string;
    readonly valor: string;
}

/** Uma linha de lista: habilidade, item, sequela. Texto vazio é o que ela não tem. */
export interface FichaLeituraItemDto {
    readonly nome: string;
    /** De onde vem ou o que é, como a categoria. */
    readonly etiqueta: string;
    /** À direita do nome, como a quantidade ou o custo. */
    readonly valor: string;
    /** Os números numa linha só. */
    readonly resumo: string;
    readonly texto: string;
    /** O que vai dentro dela, como as modificações. */
    readonly detalhes: readonly string[];
}
