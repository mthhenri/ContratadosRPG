import { dividirParaBaixo, type DadoDto as Dado } from "../comum";
import type { CondicaoEnum } from "../enums";
import { CONDICOES } from "../estado";
import { DADOS_ATAQUE, PRECOS_CONDICAO } from "./ataques.dados";

// Os pontos de um ataque compram dados e uma condição, e o que sobra vira dano fixo. A conta é a
// mesma para as criaturas e para os NPCs.
//
// Guia: "Comprando o Dano" e "Ataques com Condição".

// A condição que o ataque leva. É só uma.
export interface CondicaoAtaque {
    readonly condicao: CondicaoEnum;

    // Só nas condições de dano, como o 1D6 do Sangramento.
    readonly dado?: Dado;
}

/** Preço de um dado = metade das faces. */
export function calcularPrecoDados(dados: readonly Dado[]): number {
    return dados.reduce(
        (soma, { faces, quantidade }) => soma + quantidade * dividirParaBaixo(faces, 2), 0,
    );
}

/** Preço da condição = o da tabela, ou o do dado dela. Em área, o dobro. */
export function calcularPrecoCondicao(
    { condicao, dado }: CondicaoAtaque, emArea = false,
): number {
    const preco = PRECOS_CONDICAO[condicao];

    if (!preco) return 0;

    const pontos = preco.pontos ?? calcularPrecoDados(dado ? [dado] : []);

    return pontos * (emArea ? 2 : 1);
}

/** Os dados que um ataque não pode ter. */
export function conferirDados(dados: readonly Dado[]): readonly string[] {
    return dados
        .filter(({ faces }) => !DADOS_ATAQUE.includes(faces))
        .map(({ faces }) => `D${faces} não tem preço no Guia.`);
}

/** Avisa quando os dados e a condição custam mais que os pontos que podem comprar. */
export function conferirGasto(gasto: number, limite: number): readonly string[] {
    return gasto > limite
        ? [`Os dados e a condição custam ${gasto} pontos, e há ${limite}.`] : [];
}

/** O que impede a condição de entrar no ataque. */
export function conferirCondicao(
    { condicao, dado }: CondicaoAtaque, emArea = false,
): readonly string[] {
    const { nome } = CONDICOES[condicao];
    const preco = PRECOS_CONDICAO[condicao];

    if (!preco) return [`${nome} não tem preço no Guia.`];
    if (preco.nuncaEmArea && emArea) return [`${nome} não entra em ataque em área.`];
    if (preco.pontos === null && !dado) return [`Falta o dado de ${nome}.`];

    return dado ? conferirDados([dado]) : [];
}
