import type { AtributoEnum, NumeroAgenteEnum, TipoDanoEnum } from "../enums";

/** Um pedaço de um número da ficha, com o nome de onde ele veio. */
export interface ParcelaDto {
    readonly origem: string;
    readonly valor: number;
    /** Como se chegou ao valor, quando ele não é direto: "5 × 3". */
    readonly detalhe?: string;
}

/** Um número da ficha com a conta aberta. As parcelas somam o total. */
export interface ContaDto {
    readonly total: number;
    readonly parcelas: readonly ParcelaDto[];
}

/** Qual número da ficha: alguns existem uma vez por atributo ou por tipo de dano. */
export interface NumeroAlvoDto {
    readonly numero: NumeroAgenteEnum;
    /** Obrigatório em `ATRIBUTO`, `DADOS_TESTE`, `VALOR_TESTE` e `DT_ATRIBUTO`. */
    readonly atributo?: AtributoEnum;
    /** Obrigatório em `RESISTENCIA_TIPO`. */
    readonly tipoDano?: TipoDanoEnum;
}

/** Bônus ou penalidade num número da ficha. Sai junto com a origem. */
export interface BonusDto extends NumeroAlvoDto, Omit<ParcelaDto, "detalhe"> {}

// Um bônus ainda sem o nome de quem o deu.
export type BonusSemOrigem = Omit<BonusDto, "origem">;

/** Ajuste feito na mão: guarda só a diferença para a conta da regra. */
export interface AjusteDto extends NumeroAlvoDto {
    readonly diferenca: number;
}

/** O que muda um número além da regra dele: bônus com dono e ajustes na mão. */
export interface ModificadoresDto {
    readonly bonus?: readonly BonusDto[];
    readonly ajustes?: readonly AjusteDto[];
}

/** Entrada de `montarConta`. */
export interface ContaMontarDto extends ModificadoresDto {
    readonly alvo: NumeroAlvoDto;
    readonly base: readonly ParcelaDto[];
    /** Piso do número pela regra. O ajuste na mão vem depois dele. */
    readonly minimo?: number;
}
