import {
    dividirParaBaixo, normalizarPeso, type BaseAgente, type ContaDto as Conta,
    type ParcelaDto as Parcela,
} from "../comum";
import {
    AtributoEnum, CategoriaItemEnum, ItemEnum, ModificacaoEnum, NumeroAgenteEnum,
} from "../enums";
import { estaFuncionando, listarModificacoes, type ItemAgente } from "./item-agente";
import { ITENS } from "./itens.dados";
import {
    COMPARTIMENTOS, NOME_MODIFICACAO, PESO_MODIFICACAO, PESO_PROPRIO,
} from "./modificacoes.dados";

// Tudo o que o agente carrega.
export interface Carga {
    readonly itens: readonly ItemAgente[];

    // Habilidade Paiol: os Explosivos pesam metade.
    readonly paiol?: boolean;

    // Fragmentos soltos no inventário.
    readonly fragmentosSoltos?: number;
}

// Quem pesa metade nunca fica abaixo disto.
const PESO_MINIMO_METADE = 0.5;

const PESO_FRAGMENTO = 1;

// Calcula quanto cada item pesa, quanto o agente carrega e quanto ele aguenta.
//
// Livro: "Inventário", "Custo, Peso e Aplicação em Campo", "Akimbo" e "Armazenamento".
export class CalculadorInventario {
    constructor(private readonly carga: Carga) {}

    /**
     * Peso de uma unidade. Na ordem: o da loja, o dobro do par, a metade, o que alivia e, por cima,
     * o das modificações.
     */
    calcularPeso({ item, modificacoes, emUso }: ItemAgente): Conta {
        const { nome, peso: base, categoria } = ITENS[item];
        const parcelas: Parcela[] = [{ origem: nome, valor: base }];

        // O armazenamento em uso não pesa.
        if (emUso && categoria === CategoriaItemEnum.ARMAZENAMENTO) {
            return { total: 0, parcelas: [...parcelas, { origem: "Em uso", valor: -base }] };
        }

        let peso = base;

        // Troca o peso e anota a diferença com o nome de quem a causou.
        const mudar = (origem: string, novo: number): void => {
            if (novo !== peso) parcelas.push({ origem, valor: normalizarPeso(novo - peso) });

            peso = novo;
        };

        if (modificacoes.AKIMBO) mudar("Akimbo", peso * 2);

        if (this.pesaMetade(item)) {
            mudar("Metade do peso", Math.max(PESO_MINIMO_METADE, dividirParaBaixo(peso, 2)));
        }

        // Camuflada e Disfarçada aliviam por empilhamento; a Furtiva, uma vez só.
        const alivios = [
            [ModificacaoEnum.CAMUFLADA, modificacoes.CAMUFLADA ?? 0],
            [ModificacaoEnum.DISFARCADA, modificacoes.DISFARCADA ?? 0],
            [ModificacaoEnum.FURTIVA, modificacoes.FURTIVA ? 1 : 0],
        ] as const;

        // O alívio vai até 1. Quem já pesava menos que isso fica como está.
        for (const [modificacao, quanto] of alivios) {
            mudar(NOME_MODIFICACAO[modificacao], Math.min(peso, Math.max(1, peso - quanto)));
        }

        for (const [modificacao, empilhamentos] of listarModificacoes(modificacoes)) {
            const cada = PESO_PROPRIO[modificacao] ?? PESO_MODIFICACAO;

            mudar(NOME_MODIFICACAO[modificacao], normalizarPeso(peso + empilhamentos * cada));
        }

        return { total: normalizarPeso(peso), parcelas };
    }

    /** Peso carregado = itens fora da Pochete + 1 por Fragmento solto. */
    calcularPesoCarregado(): number {
        const { itens, fragmentosSoltos = 0 } = this.carga;
        const temPochete = this.temPochete();

        const pesoItens = itens.reduce((total, item) => {
            const guardados = temPochete ? item.naPochete ?? 0 : 0;
            const quantidade = Math.max(0, item.quantidade - guardados);

            return total + quantidade * this.calcularPeso(item).total;
        }, 0);

        return normalizarPeso(pesoItens + fragmentosSoltos * PESO_FRAGMENTO);
    }

    /** Inventário máximo = Força × 5 + mochila. Com Força 0, é 3; negativa, 0. */
    calcularMaximo(agente: BaseAgente): Conta {
        const forca = agente.atributos[AtributoEnum.FORCA];
        const semForca = forca === 0 ? 3 : 0;

        return agente.montarConta(NumeroAgenteEnum.INVENTARIO, [
            { origem: "Força", valor: forca > 0 ? forca * 5 : semForca },
        ]);
    }

    /** Se há uma Pochete funcionando. Fora de uso ou quebrada, ela não tira peso de ninguém. */
    temPochete(): boolean {
        return this.carga.itens.some((item) =>
            item.item === ItemEnum.POCHETE && estaFuncionando(item));
    }

    /** Se o Paiol ou um Compartimento corta o peso deste item pela metade. */
    private pesaMetade(item: ItemEnum): boolean {
        const { categoria, peso } = ITENS[item];

        // O Paiol vale para todo Explosivo, menos o Míssil (autor, 28/12/2026).
        const doPaiol = categoria === CategoriaItemEnum.EXPLOSIVO && item !== ItemEnum.MISSIL;

        if (this.carga.paiol && doPaiol) return true;

        const compartimento = COMPARTIMENTOS[categoria];

        // O Compartimento só vale para item de 1 de peso ou mais.
        if (!compartimento || peso < 1) return false;

        return this.carga.itens.some((mochila) => {
            // Cada um vale para um item só: o primeiro escolhido da categoria dele.
            const escolhido = mochila.alvos?.find((alvo) => ITENS[alvo].categoria === categoria);

            return estaFuncionando(mochila)
                && Boolean(mochila.modificacoes[compartimento])
                && escolhido === item;
        });
    }
}

/** Lotado não é Sobrecarregado; passar por 0,1 já é. */
export function estaSobrecarregado(peso: number, inventarioMaximo: number): boolean {
    return normalizarPeso(peso) > normalizarPeso(inventarioMaximo);
}
