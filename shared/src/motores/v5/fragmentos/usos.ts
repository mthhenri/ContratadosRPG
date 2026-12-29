import { CategoriaItemEnum, ItemEnum, ModificacaoEnum, UsoFragmentoEnum } from "../enums";
import { ITENS, type ItemAgente } from "../equipamento";
import type { FragmentoAgente } from "./fragmento-agente";

// Onde um fragmento pode estar: na carne, acoplado, forjado, solto ou no Estojo.
//
// Livro: "Usos" e "Itens Operacionais" (Estojo de Contenção).

const NAO_FORJA: readonly CategoriaItemEnum[] = [
    CategoriaItemEnum.MUNICAO, CategoriaItemEnum.EXPLOSIVO, CategoriaItemEnum.ARMAZENAMENTO,
    CategoriaItemEnum.MEDICINAL, CategoriaItemEnum.OPERACIONAL,
];

/** Um fragmento só vira arma ou Proteção da loja. */
export function podeForjar(item: ItemEnum): boolean {
    return !NAO_FORJA.includes(ITENS[item].categoria);
}

/** Um fragmento acoplado por item, ou um por arma do par Akimbo. O Forjado não aceita nenhum. */
export function contarEncaixes(
    { modificacoes }: Pick<ItemAgente, "modificacoes">, forjado: boolean,
): number {
    if (forjado) return 0;

    return modificacoes[ModificacaoEnum.AKIMBO] ? 2 : 1;
}

/** Se o fragmento virou um par Akimbo, que custa mais Energia máxima. */
export function ehParForjado(
    { uso, itemId }: Pick<FragmentoAgente, "uso" | "itemId">, itens: readonly ItemAgente[] = [],
): boolean {
    if (uso !== UsoFragmentoEnum.FORJADO) return false;

    return itens.some(({ id, modificacoes }) => id === itemId && Boolean(modificacoes.AKIMBO));
}

/**
 * Os fragmentos como estão agora: o que não tem um Estojo inteiro sai da contenção e fica solto,
 * com o custo e o peso dele.
 */
export function listarFragmentosVigentes(
    fragmentos: readonly FragmentoAgente[], itens: readonly ItemAgente[],
): readonly FragmentoAgente[] {
    return fragmentos.map((fragmento) => {
        const saiu = fragmento.uso === UsoFragmentoEnum.NO_ESTOJO
            && !estaContido(fragmento, fragmentos, itens);

        return saiu ? { ...fragmento, uso: UsoFragmentoEnum.SOLTO } : fragmento;
    });
}

/** Cada Estojo inteiro guarda um fragmento. Os que passam da quantidade ficam de fora. */
function estaContido(
    { id, itemId }: FragmentoAgente, fragmentos: readonly FragmentoAgente[],
    itens: readonly ItemAgente[],
): boolean {
    const estojo = itens.find((item) => item.id === itemId);

    if (estojo?.item !== ItemEnum.ESTOJO_DE_CONTENCAO || estojo.quebrado) return false;

    const guardados = fragmentos.filter((outro) =>
        outro.uso === UsoFragmentoEnum.NO_ESTOJO && outro.itemId === itemId);

    return guardados.findIndex((outro) => outro.id === id) < estojo.quantidade;
}
