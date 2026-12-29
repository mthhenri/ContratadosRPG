import { dividirParaBaixo } from "../comum";
import { FuncaoBaseEnum } from "../enums";
import { EFEITO_POR_NIVEL } from "./aposentadoria.dados";

// O que um funcionário da Base dá ao esquadrão. Duas funções iguais não somam: vale a de maior
// nível. Livro: "Tornar-se Funcionário".

const NIVEL_MAXIMO_FUNCAO = 5;

/** O número que a função dá naquele nível. O que ele mede está em `EFEITO_POR_NIVEL`. */
export function obterEfeitoFuncao(funcao: FuncaoBaseEnum, nivel: number): number {
    if (nivel <= 0) return 0;

    return EFEITO_POR_NIVEL[funcao][Math.min(NIVEL_MAXIMO_FUNCAO, nivel) - 1];
}

/**
 * Preço com o desconto do Fornecedor Especializado ou do Consultor de Armamento. Quem compra diz se
 * o item é da categoria escolhida.
 */
export function calcularPrecoComFuncao(
    preco: number,
    funcao: FuncaoBaseEnum.FORNECEDOR_ESPECIALIZADO | FuncaoBaseEnum.CONSULTOR_DE_ARMAMENTO,
    nivel: number,
): number {
    return dividirParaBaixo(preco * (100 - obterEfeitoFuncao(funcao, nivel)), 100);
}

/** O que o Analista soma contra a criatura da missão: inteiro no teste, metade no resto. */
export function calcularBonusAnalista(
    nivel: number,
): { readonly teste: number; readonly ataqueOuReacao: number } {
    const teste = obterEfeitoFuncao(FuncaoBaseEnum.ANALISTA_DE_INTELIGENCIA, nivel);

    return { teste, ataqueOuReacao: dividirParaBaixo(teste, 2) };
}
