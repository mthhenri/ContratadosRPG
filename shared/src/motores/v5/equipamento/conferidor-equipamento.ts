import { CategoriaItemEnum, ItemEnum, PorteEnum, type ModificacaoEnum } from "../enums";
import { CalculadorInventario } from "./calculador-inventario";
import type { ItemAgente } from "./item-agente";
import { ITENS } from "./itens.dados";
import { COMPARTIMENTOS, NOME_MODIFICACAO } from "./modificacoes.dados";

// Os itens do agente e o que muda o jeito de usá-los.
export interface EquipamentoConferido {
    readonly itens: readonly ItemAgente[];

    // Habilidade Paiol: muda o peso dos Explosivos na Pochete.
    readonly paiol?: boolean;

    // Maestria Mão Pesada: arma corpo a corpo de duas mãos numa mão só.
    readonly maoPesada?: boolean;
}

const MAOS_AGENTE = 2;
const ITENS_POCHETE = 4;
const PESO_POCHETE = 1;

// As categorias que ocupam as mãos.
const OCUPAM_MAOS: readonly CategoriaItemEnum[] = [
    CategoriaItemEnum.CORPO_A_CORPO, CategoriaItemEnum.ARMA_DE_FOGO, CategoriaItemEnum.ESCUDO,
];

// Confere o que o agente usa ao mesmo tempo, as mãos dele e o que está na mochila e na Pochete.
//
// Livro: "Uso, Durabilidade e Reparo", "Proteções", "Armazenamento" e "Maestrias" (Mão Pesada).
export class ConferidorEquipamento {
    private readonly emUso: readonly ItemAgente[];

    constructor(private readonly equipamento: EquipamentoConferido) {
        this.emUso = equipamento.itens.filter((item) => item.emUso);
    }

    /** O que não fecha, em texto. Vazio quando está tudo certo. */
    listarProblemas(): readonly string[] {
        return [
            ...this.conferirRepetidos(),
            ...this.conferirMaos(),
            ...this.conferirCompartimentos(),
            ...this.conferirPochete(),
        ];
    }

    /** Uma proteção de Corpo, um escudo, uma mochila e uma Pochete de cada vez. */
    private conferirRepetidos(): readonly string[] {
        const { ARMAZENAMENTO, ESCUDO, PROTECAO } = CategoriaItemEnum;

        const armazenamento = this.contarCategoria(ARMAZENAMENTO);
        const pochetes = this.contarUnidades(({ item }) => item === ItemEnum.POCHETE);

        const problemas: string[] = [];

        if (this.contarCategoria(PROTECAO) > 1) {
            problemas.push("Só uma proteção de Corpo conta por vez.");
        }

        if (this.contarCategoria(ESCUDO) > 1) problemas.push("Só um escudo conta por vez.");

        // A Pochete é armazenamento, mas pode ser usada junto da mochila.
        if (armazenamento - pochetes > 1) problemas.push("Cada agente usa uma mochila só.");
        if (pochetes > 1) problemas.push("Cada agente usa uma Pochete só.");

        return problemas;
    }

    /** O que está em uso cabe em duas mãos. */
    private conferirMaos(): readonly string[] {
        const maos = this.emUso.reduce(
            (total, item) => total + item.quantidade * this.contarMaos(item), 0,
        );

        return maos > MAOS_AGENTE ? [`Os itens em uso pedem ${maos} mãos.`] : [];
    }

    /** Cada Compartimento da mochila escolhe um item, e um só. */
    private conferirCompartimentos(): readonly string[] {
        const listarCategorias = ({ alvos = [] }: ItemAgente): readonly CategoriaItemEnum[] =>
            alvos.map((alvo) => ITENS[alvo].categoria);

        const temRepetido = this.equipamento.itens.some((item) => {
            const categorias = listarCategorias(item);

            return new Set(categorias).size < categorias.length;
        });

        const problemas = temRepetido ? ["Cada Compartimento da mochila escolhe um item só."] : [];

        const compartimentos =
            Object.entries(COMPARTIMENTOS) as [CategoriaItemEnum, ModificacaoEnum][];

        // Sem escolha, o Compartimento não alivia o peso de nada.
        for (const item of this.emUso) {
            for (const [categoria, compartimento] of compartimentos) {
                const vazio = item.modificacoes[compartimento]
                    && !listarCategorias(item).includes(categoria);

                if (vazio) {
                    problemas.push(`Falta escolher o item do ${NOME_MODIFICACAO[compartimento]}.`);
                }
            }
        }

        return problemas;
    }

    /** A Pochete em uso guarda até 4 itens, de até 1 de peso cada. */
    private conferirPochete(): readonly string[] {
        const { itens, paiol } = this.equipamento;
        const inventario = new CalculadorInventario({ itens, paiol });

        const guardados = itens.filter(({ naPochete = 0 }) => naPochete > 0);
        const total = guardados.reduce((soma, { naPochete = 0 }) => soma + naPochete, 0);

        const problemas: string[] = [];

        if (total > 0 && !inventario.temPochete()) {
            problemas.push("Há itens na Pochete, mas nenhuma Pochete em uso.");
        }

        if (total > ITENS_POCHETE) {
            problemas.push(`A Pochete guarda ${ITENS_POCHETE} itens, e há ${total}.`);
        }

        const pesados = guardados.filter((item) =>
            inventario.calcularPeso(item).total > PESO_POCHETE);

        return [
            ...problemas,
            ...pesados.map(({ item }) =>
                `${ITENS[item].nome} pesa mais que ${PESO_POCHETE} e não cabe na Pochete.`),
        ];
    }

    /** Quantas mãos uma unidade ocupa. A arma exótica não tem porte no livro e fica de fora. */
    private contarMaos({ item, duasMaos, modificacoes }: ItemAgente): number {
        const { categoria, porte } = ITENS[item];
        const ocupa = OCUPAM_MAOS.includes(categoria) || item === ItemEnum.ANCORA_MNEMONICA;

        if (!ocupa) return 0;

        if (porte === PorteEnum.UMA_MAO) return modificacoes.AKIMBO ? 2 : 1;
        if (porte === PorteEnum.UMA_OU_DUAS_MAOS) return duasMaos ? 2 : 1;
        if (porte !== PorteEnum.DUAS_MAOS) return 0;

        const corpoACorpo = categoria === CategoriaItemEnum.CORPO_A_CORPO;

        return this.equipamento.maoPesada && corpoACorpo ? 1 : 2;
    }

    private contarCategoria(categoria: CategoriaItemEnum): number {
        return this.contarUnidades(({ item }) => ITENS[item].categoria === categoria);
    }

    private contarUnidades(filtro: (item: ItemAgente) => boolean): number {
        return this.emUso.filter(filtro)
            .reduce((total, { quantidade }) => total + quantidade, 0);
    }
}
