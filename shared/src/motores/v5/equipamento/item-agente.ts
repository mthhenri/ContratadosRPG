import type { ItemEnum, ModificacaoEnum, SubtipoDanoEnum } from "../enums";

// Os empilhamentos de cada modificação de um item.
export type Modificacoes = Readonly<Partial<Record<ModificacaoEnum, number>>>;

// Um item que o agente carrega.
//
// Os campos usam /** */ porque a documentação da API copia o texto deles.
export interface ItemAgente {
    readonly id: string;
    readonly item: ItemEnum;
    readonly quantidade: number;
    readonly modificacoes: Modificacoes;

    /** Em mãos, vestido ou ativo. Fora de uso, ele só pesa. */
    readonly emUso: boolean;

    /** Quebrado não tem efeito nenhum até o reparo. */
    readonly quebrado?: boolean;

    /** Arma que usa esta munição. */
    readonly armaId?: string;

    /** O item escolhido em cada Compartimento desta mochila: um Medicinal e um Operacional. */
    readonly alvos?: readonly ItemEnum[];

    /** Quantas unidades estão na Pochete, fora do inventário. */
    readonly naPochete?: number;

    /** O Acessório de Combate usado com as duas mãos. */
    readonly duasMaos?: boolean;

    /** Subtipo Físico escolhido na compra da arma corpo a corpo. */
    readonly subtipo?: SubtipoDanoEnum;

    /** Fragmento Forjado: o item saiu de graça, e as modificações custam o dobro. */
    readonly forjado?: boolean;

    /** Explosivo montado com sucata: as modificações dele não olham a patente. */
    readonly montado?: boolean;

    /** Item de herança: fora dos limites da patente. */
    readonly heranca?: boolean;

    /** Sobrecarregar: a modificação com o efeito dobrado até o fim da cena. */
    readonly sobrecarregada?: ModificacaoEnum;

    /** A que foi sobrecarregada e espera o teste de Intelecto: até lá, ela não faz nada. */
    readonly desativada?: ModificacaoEnum;

    /** Reforço: +1 dado de dano até o fim da cena. */
    readonly reforcado?: boolean;
}

/** Se o item funciona agora: em uso, inteiro e com pelo menos uma unidade. */
export function estaFuncionando({ emUso, quebrado, quantidade }: ItemAgente): boolean {
    return emUso && !quebrado && quantidade > 0;
}

/** As modificações que o item tem, cada uma com os empilhamentos. */
export function listarModificacoes(
    modificacoes: Modificacoes,
): readonly (readonly [ModificacaoEnum, number])[] {
    const todas = Object.entries(modificacoes) as [ModificacaoEnum, number][];

    return todas.filter(([, empilhamentos]) => empilhamentos > 0);
}

/** Vagas ocupadas = soma dos empilhamentos. Cada um ocupa uma. */
export function contarVagas(modificacoes: Modificacoes): number {
    return listarModificacoes(modificacoes)
        .reduce((total, [, empilhamentos]) => total + empilhamentos, 0);
}
