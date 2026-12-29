import { CategoriaItemEnum, type ModificacaoEnum } from "../enums";
import { listarModificacoes, type ItemAgente, type Modificacoes } from "./item-agente";
import { ITENS } from "./itens.dados";
import { COM_NUMERO, COM_NUMERO_NO_SEGUNDO } from "./modificacoes.dados";

// O Sobrecarregar dobra o efeito de uma modificação até o fim da cena. Depois ela fica desativada
// até alguém passar no teste de `calcularReativacao`.
//
// Livro: "Engenheiro" (Sobrecarregar).

/** Se o item é uma arma ou um Explosivo. O escudo só é arma com o Combativo. */
export function podeSobrecarregar({ item, modificacoes }: ItemAgente): boolean {
    const { ARMA_DE_FOGO, CORPO_A_CORPO, ESCUDO, EXOTICO, EXPLOSIVO } = CategoriaItemEnum;
    const { categoria } = ITENS[item];

    if (categoria === ESCUDO) return Boolean(modificacoes.COMBATIVO);

    return [ARMA_DE_FOGO, CORPO_A_CORPO, EXOTICO, EXPLOSIVO].includes(categoria);
}

/** As modificações que o Sobrecarregar pode escolher neste item: as que têm um número. */
export function listarSobrecarregaveis(item: ItemAgente): readonly ModificacaoEnum[] {
    if (!podeSobrecarregar(item)) return [];

    return listarModificacoes(item.modificacoes)
        .filter(([modificacao, empilhamentos]) => {
            if (modificacao === item.desativada) return false;
            if (COM_NUMERO.includes(modificacao)) return true;

            return empilhamentos > 1 && COM_NUMERO_NO_SEGUNDO.includes(modificacao);
        })
        .map(([modificacao]) => modificacao);
}

/** Quantas vezes o número de uma modificação conta: 2 na sobrecarregada, 0 na desativada. */
export function contarVezes(
    { desativada, sobrecarregada }: Pick<ItemAgente, "desativada" | "sobrecarregada">,
    modificacao: ModificacaoEnum,
): 0 | 1 | 2 {
    if (desativada === modificacao) return 0;

    return sobrecarregada === modificacao ? 2 : 1;
}

/** As modificações do item que funcionam agora: todas, menos a desativada. */
export function listarModificacoesVigentes(
    { desativada, modificacoes }: Pick<ItemAgente, "desativada" | "modificacoes">,
): Modificacoes {
    if (!desativada || !modificacoes[desativada]) return modificacoes;

    return { ...modificacoes, [desativada]: undefined };
}
