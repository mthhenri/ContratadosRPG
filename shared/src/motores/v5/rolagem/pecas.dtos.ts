import type { AtributoEnum, SubtipoDanoEnum, TipoDanoEnum } from "../enums";

// Uma expressão em peças: é o que o montador de rolagem mostra e edita.

export interface DanoPecaDto {
    readonly tipo: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

export type FontePeca = AtributoEnum | "NIVEL";

// O que toda peça tem: se soma ou tira, e de que dano é.
export interface PecaDto {
    readonly sinal: 1 | -1;
    readonly dano?: DanoPecaDto;
}

export interface PecaDadoDto extends PecaDto {
    readonly forma: "DADO";

    // Um número de dados, ou a conta que diz quantos, como "FOR" ou "FOR+1".
    readonly quantidade: number | string;

    readonly faces: number;
    readonly manter?: { readonly quantos: number; readonly quais: "maiores" | "menores" };
    readonly explode?: boolean;
}

export interface PecaFonteDto extends PecaDto {
    readonly forma: "FONTE";
    readonly fonte: FontePeca;
    readonly multiplicador?: number;
    readonly divisor?: number;
}

export interface PecaNumeroDto extends PecaDto {
    readonly forma: "NUMERO";
    readonly valor: number;
}

export interface PecaContaDto extends PecaDto {
    readonly forma: "CONTA";
    readonly texto: string;
}

export interface PecaTesteDto extends PecaDto {
    readonly forma: "TESTE";

    // A conta entre as chaves, como "LUT+1".
    readonly dados: string;

    // Margem de crítico. 1 é só o 20.
    readonly margem: number;
}

export type PecaExpressaoDto =
    PecaDadoDto | PecaFonteDto | PecaNumeroDto | PecaContaDto | PecaTesteDto;

export interface ExpressaoPecasDto {
    readonly pecas: readonly PecaExpressaoDto[];
    readonly repeticoes: number;
}

// O que uma rolagem pode dar, sem as repetições.
export interface ExpressaoFaixaDto {
    readonly minimo: number;
    readonly maximo: number;
    readonly media: number;
}
