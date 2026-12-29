import { montarContaLivre, type ContaDto as Conta } from "../comum";
import { ModificacaoEnum, type ItemEnum } from "../enums";
import { listarModificacoes, type Modificacoes } from "./item-agente";
import { ITENS } from "./itens.dados";
import { LeitorModificacoes } from "./leitor-modificacoes";
import { NOME_MODIFICACAO, PRECO_MODIFICACAO } from "./modificacoes.dados";

// Um item com preço.
export interface ItemPreco {
    readonly item: ItemEnum;
    readonly modificacoes: Modificacoes;

    // Fragmento Forjado: o item sai de graça, e o par se paga em Energia máxima.
    readonly forjado?: boolean;
}

// O que muda no preço de uma unidade quando as modificações dela mudam.
export interface TrocaModificacoes {
    // Preço do que entra.
    readonly custo: Conta;

    // Valor do que sai. Quanto dele volta depende de como o agente o entrega.
    readonly retirado: number;
}

// Quanto uma modificação do item custou.
interface PrecoModificacao {
    readonly modificacao: ModificacaoEnum;
    readonly valor: number;
}

// Calcula o preço de uma unidade de um item e o de trocar as modificações dela.
//
// Livro: "Custo, Peso e Aplicação em Campo", "Akimbo" e "Usos" (Forjado).
export class CalculadorPreco {
    constructor(private readonly item: ItemPreco) {}

    /** Preço = item + modificações. */
    calcularPreco(): Conta {
        const { nome, custo } = ITENS[this.item.item];

        return montarContaLivre([
            { origem: nome, valor: this.item.forjado ? 0 : custo },
            ...this.listarPrecos().map(({ modificacao, valor }) =>
                ({ origem: NOME_MODIFICACAO[modificacao], valor })),
        ]);
    }

    /**
     * Troca = preço de cada modificação depois − antes. A que sai não paga a que entra. O Akimbo
     * posto por último cobra a diferença das que já estavam: a ordem das compras não muda o total.
     */
    calcularTroca(modificacoes: Modificacoes): TrocaModificacoes {
        const antes = this.listarPrecos();
        const depois = new CalculadorPreco({ ...this.item, modificacoes }).listarPrecos();

        const mudaram = new Set([...antes, ...depois].map(({ modificacao }) => modificacao));
        const obterValor = (precos: readonly PrecoModificacao[], nome: ModificacaoEnum): number =>
            precos.find(({ modificacao }) => modificacao === nome)?.valor ?? 0;

        const diferencas = [...mudaram].map((modificacao) => ({
            origem: NOME_MODIFICACAO[modificacao],
            valor: obterValor(depois, modificacao) - obterValor(antes, modificacao),
        }));

        return {
            custo: montarContaLivre(diferencas.filter(({ valor }) => valor > 0)),
            retirado: diferencas.reduce((total, { valor }) => total + Math.max(0, -valor), 0),
        };
    }

    /**
     * Modificação = compras × preço da categoria. O par encarece em 50%, e o Forjado dobra. Quem já
     * começa com 2 empilhamentos paga uma vez só por eles.
     */
    private listarPrecos(): readonly PrecoModificacao[] {
        const { item, modificacoes, forjado } = this.item;
        const { categoria, custo } = ITENS[item];
        const { aceitas } = new LeitorModificacoes(this.item);

        const par = Boolean(modificacoes.AKIMBO);
        const cada = (PRECO_MODIFICACAO[categoria] ?? 0) * (par ? 1.5 : 1) * (forjado ? 2 : 1);

        const outras = listarModificacoes(modificacoes)
            .filter(([modificacao]) => modificacao !== ModificacaoEnum.AKIMBO)
            .map(([modificacao, empilhamentos]) => {
                const inicial = aceitas[modificacao]?.inicial ?? 1;
                const compras = empilhamentos - inicial + 1;

                return { modificacao, valor: compras * cada };
            });

        if (!par || forjado) return outras;

        // O Akimbo custa o preço do próprio item.
        return [{ modificacao: ModificacaoEnum.AKIMBO, valor: custo }, ...outras];
    }
}

/** Venda = metade do preço, para baixo. */
export function calcularVendaItem(preco: number): number {
    return Math.floor(preco / 2);
}
