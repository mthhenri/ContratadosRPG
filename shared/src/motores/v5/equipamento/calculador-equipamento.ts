import type { BonusDto as Bonus, ParcelaDto as Parcela } from "../comum";
import {
    AtributoEnum, CategoriaItemEnum, ItemEnum, ModificacaoEnum, NumeroAgenteEnum, TipoDanoEnum,
} from "../enums";
import { ESCUDOS, INVENTARIO_MOCHILA, PROTECOES } from "./armas.dados";
import type { ItemAgente } from "./item-agente";
import { ITENS } from "./itens.dados";
import { contarVezes } from "./sobrecarga";

// O que o agente veste e carrega.
export interface Equipamento {
    readonly itens: readonly ItemAgente[];

    // Soma em cada resistência de loja das proteções e dos escudos, como o Tanque.
    readonly resistenciaPorItem?: readonly Parcela[];
}

const { FISICO, BALISTICO, EXPLOSAO, QUIMICO, MENTAL } = TipoDanoEnum;

// Os tipos que um escudo e as Camadas Extras seguram.
const FISICO_BALISTICO: readonly TipoDanoEnum[] = [FISICO, BALISTICO];

// Diz o que o equipamento soma e tira nos números da ficha.
//
// Só conta o que está em uso e inteiro, no máximo uma proteção de Corpo, um escudo e uma mochila.
//
// Livro: "Uso, Durabilidade e Reparo", "Proteções", "Escudos", "Armazenamento" e "Equipamentos de
// Campo".
export class CalculadorEquipamento {
    private readonly inteiros: readonly ItemAgente[];
    private readonly emUso: readonly ItemAgente[];

    constructor(private readonly equipamento: Equipamento) {
        this.inteiros = equipamento.itens.filter(({ quebrado, quantidade }) =>
            !quebrado && quantidade > 0);
        this.emUso = this.inteiros.filter((item) => item.emUso);
    }

    /** Tudo o que o equipamento muda na ficha, com o nome de quem dá. */
    listarBonus(): readonly Bonus[] {
        const { ARMAZENAMENTO, ESCUDO, PROTECAO } = CategoriaItemEnum;

        return [
            ...this.escolherMaior(PROTECAO, (item) => this.listarBonusProtecao(item)),
            ...this.escolherMaior(ESCUDO, (item) => this.listarBonusProtecao(item)),
            ...this.escolherMaior(ARMAZENAMENTO, (item) => this.listarBonusMochila(item)),
            ...this.listarBonusAvulsos(),
        ];
    }

    /** De cada lugar do corpo, só conta um item: o que soma mais. */
    private escolherMaior(
        categoria: CategoriaItemEnum, listar: (item: ItemAgente) => readonly Bonus[],
    ): readonly Bonus[] {
        const somar = (lista: readonly Bonus[]): number =>
            lista.reduce((total, { valor }) => total + valor, 0);

        const opcoes = this.emUso
            .filter(({ item }) => ITENS[item].categoria === categoria)
            .map(listar)
            .filter((lista) => lista.length > 0);

        // No empate, fica o primeiro.
        return opcoes.reduce(
            (melhor, opcao) => (somar(opcao) > somar(melhor) ? opcao : melhor), opcoes[0] ?? [],
        );
    }

    /** O que uma proteção ou um escudo muda: resistências, Defesa, Resistir e penalidades. */
    private listarBonusProtecao(item: ItemAgente): readonly Bonus[] {
        const { AJUSTADA = 0, SINTONIZADOR_NEURAL = 0 } = item.modificacoes;
        const { nome, categoria } = ITENS[item.item];

        const lista: Bonus[] = [
            ...this.listarResistenciasBase(item), ...this.listarResistenciasNovas(item),
        ];

        // Na proteção, a compra já ocupa 2 empilhamentos e dá +1. No escudo, é sempre +1.
        if (AJUSTADA) {
            lista.push({
                numero: NumeroAgenteEnum.DEFESA,
                origem: `Ajustada (${nome})`,
                valor: categoria === CategoriaItemEnum.ESCUDO ? 1 : AJUSTADA - 1,
            });
        }

        if (SINTONIZADOR_NEURAL) {
            lista.push({
                numero: NumeroAgenteEnum.RESISTIR,
                origem: "Sintonizador Neural",
                valor: SINTONIZADOR_NEURAL,
            });
        }

        const armaduraPesada = item.item === ItemEnum.ARMADURA_PESADA;

        if (armaduraPesada || item.item === ItemEnum.ESCUDO_BARREIRA_MOVEL) {
            lista.push({
                numero: NumeroAgenteEnum.DADOS_TESTE,
                atributo: AtributoEnum.DESTREZA,
                origem: nome,
                valor: -1,
            });
        }

        if (armaduraPesada) {
            lista.push({ numero: NumeroAgenteEnum.ESQUIVAR, origem: nome, valor: -2 });
        }

        return lista;
    }

    /**
     * Resistência da base = loja + Blindada + Revestida + por item − Camuflada ou Disfarçada. Não
     * passa de 0 para baixo e só mexe nos tipos que o item já segurava.
     */
    private listarResistenciasBase({ item, modificacoes }: ItemAgente): readonly Bonus[] {
        const { AKIMBO, BLINDADA = 0, CAMUFLADA = 0, DISFARCADA = 0, REVESTIDA = 0 } = modificacoes;
        const { nome } = ITENS[item];
        const porItem = this.equipamento.resistenciaPorItem ?? [];

        // A Blindada dá 3 na compra, que já ocupa 2 empilhamentos, e 6 com o 3º.
        const blindada = 3 * Math.max(0, Math.min(BLINDADA, 3) - 1);

        // O par dobra só a base do escudo.
        const doEscudo = (ESCUDOS[item]?.resistencia ?? 0) * (AKIMBO ? 2 : 1);
        const daLoja = ESCUDOS[item]
            ? FISICO_BALISTICO.map((tipo) => [tipo, doEscudo] as const)
            : Object.entries(PROTECOES[item] ?? {}) as [TipoDanoEnum, number][];

        return daLoja.flatMap(([tipo, valorLoja]) => {
            const ganhos: readonly Parcela[] = [
                { origem: nome, valor: valorLoja },
                { origem: `Blindada (${nome})`, valor: blindada },
                { origem: `Revestida (${nome})`, valor: REVESTIDA },
                ...porItem.map(({ origem, valor }) => ({ origem: `${origem} (${nome})`, valor })),
            ];

            const total = ganhos.reduce((soma, { valor }) => soma + valor, 0);
            const perda = {
                origem: `${CAMUFLADA ? "Camuflada" : "Disfarçada"} (${nome})`,
                valor: -Math.min(total, CAMUFLADA + DISFARCADA),
            };

            return [...ganhos, perda].map(({ origem, valor }) =>
                criarResistencia(tipo, origem, valor));
        }).filter(({ valor }) => valor !== 0);
    }

    /** As modificações que criam a própria resistência: +2 por empilhamento. */
    private listarResistenciasNovas({ item, modificacoes }: ItemAgente): readonly Bonus[] {
        const {
            ANTIBOMBAS = 0, HAZMAT = 0, ISOLANTE = 0, REVESTIMENTO_COGNITIVO = 0,
        } = modificacoes;

        return [
            criarResistencia(QUIMICO, "Hazmat", 2 * HAZMAT),
            criarResistencia(QUIMICO, "Isolante", 2 * ISOLANTE),
            criarResistencia(EXPLOSAO, `Antibombas (${ITENS[item].nome})`, 2 * ANTIBOMBAS),
            criarResistencia(MENTAL, "Revestimento Cognitivo", 2 * REVESTIMENTO_COGNITIVO),
        ].filter(({ valor }) => valor !== 0);
    }

    /** Mochila = o inventário dela + 2 por Compartimento Extra, e 1 de resistência por Camada. */
    private listarBonusMochila({ item, modificacoes }: ItemAgente): readonly Bonus[] {
        const { CAMADAS_EXTRAS = 0, COMPARTIMENTOS_EXTRAS = 0 } = modificacoes;
        const numero = NumeroAgenteEnum.INVENTARIO;

        const lista: readonly Bonus[] = [
            { numero, origem: ITENS[item].nome, valor: INVENTARIO_MOCHILA[item] ?? 0 },
            { numero, origem: "Compartimentos Extras", valor: 2 * COMPARTIMENTOS_EXTRAS },
            ...FISICO_BALISTICO.map((tipo) =>
                criarResistencia(tipo, "Camadas Extras", CAMADAS_EXTRAS)),
        ];

        return lista.filter(({ valor }) => valor !== 0);
    }

    /** O que não ocupa lugar no corpo. A Tática vale também com a arma guardada. */
    private listarBonusAvulsos(): readonly Bonus[] {
        const lista: Bonus[] = [];

        const taticas = this.inteiros
            .filter(({ modificacoes }) => modificacoes.TATICA)
            .map((item) => contarVezes(item, ModificacaoEnum.TATICA));
        const tatica = Math.max(0, ...taticas);

        if (tatica > 0) {
            lista.push({
                numero: NumeroAgenteEnum.DADOS_INICIATIVA, origem: "Tática", valor: tatica,
            });
        }

        if (this.temEmUso(ItemEnum.ANCORA_MNEMONICA)) {
            lista.push({ numero: NumeroAgenteEnum.RESISTIR, origem: "Âncora Mnemônica", valor: 2 });
        }

        if (this.temEmUso(ItemEnum.FONES_DE_RUIDO_BRANCO)) {
            lista.push(criarResistencia(MENTAL, "Fones de Ruído Branco", 2));
        }

        return lista;
    }

    private temEmUso(procurado: ItemEnum): boolean {
        return this.emUso.some(({ item }) => item === procurado);
    }
}

/** Um bônus de resistência a um tipo de dano. */
function criarResistencia(tipoDano: TipoDanoEnum, origem: string, valor: number): Bonus {
    return { numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano, origem, valor };
}
