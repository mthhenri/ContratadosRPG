import { cabeNaCriacao, type Atributos } from "../atributos";
import type { AtributoEnum } from "../enums";

// Um dos pontos que a classe dá na criação, e onde o jogador quer pôr.
export interface PontoBonus {
    // Os atributos que o livro dá para este ponto.
    readonly opcoes: readonly AtributoEnum[];

    readonly escolhido: AtributoEnum;

    // Os atributos com tudo, menos este ponto. Sem eles, só valem as opções do livro.
    readonly atributos?: Atributos;
}

/** Põe um ponto num atributo. */
export function somarPontoAtributo(atributos: Atributos, atributo: AtributoEnum): Atributos {
    return { ...atributos, [atributo]: atributos[atributo] + 1 };
}

/**
 * Se o ponto pode ir para o atributo escolhido. Ele só sai das opções do livro quando nenhuma delas
 * cabe nos limites da criação. Livro: "Classes e Arquétipos", Atributos Bônus.
 */
export function aceitaBonusAtributo({ opcoes, escolhido, atributos }: PontoBonus): boolean {
    if (opcoes.includes(escolhido)) return true;

    // Se os atributos já passavam do limite antes, a culpa não é deste ponto.
    if (!atributos || !cabeNaCriacao(atributos)) return false;

    return opcoes.every((opcao) => !cabeNaCriacao(somarPontoAtributo(atributos, opcao)));
}
