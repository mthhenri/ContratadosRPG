import {
    montarConta, montarContaLivre, type ContaDto as Conta, type ModificadoresDto as Modificadores,
} from "../comum";
import { NumeroAgenteEnum, type AtributoEnum } from "../enums";
import type { LesaoDto as Lesao } from "../estado/estado.dtos";
import { NOME_LESAO, obterEfeitoLesao } from "../estado/lesoes";
import {
    ATRIBUTOS, CUSTO_MAESTRIA, PONTOS_LIVRES_CRIACAO, TETO_ATRIBUTO,
} from "./atributos.dados";
import { calcularPontosAtributo } from "./niveis";

// Quanto há em cada atributo.
export type Atributos = Readonly<Record<AtributoEnum, number>>;

// O que o motor precisa saber do agente.
export interface EntradaAtributos {
    // Os pontos que o jogador distribuiu.
    readonly pontos: Atributos;

    readonly lesoes: readonly Lesao[];
    readonly modificadores?: Modificadores;
}

// De onde vêm os pontos que o agente tem para distribuir.
export interface OrigemPontos {
    readonly nivel: number;
    readonly classe: number;
    readonly treinamento: number;
    readonly instrutor: number;
    readonly temMaestria: boolean;
}

// Calcula os atributos do agente. Quem precisa de um atributo pergunta aqui.
//
// Livro: "Atributos", "Testes", "Lesões", "Maestrias" e "Níveis e Melhorias de Agente".
export class CalculadorAtributos {
    constructor(private readonly agente: EntradaAtributos) {}

    /** Atributo = pontos − 2 por lesão Mortal, com os bônus e o ajuste na mão por cima. */
    calcularValor(atributo: AtributoEnum): Conta {
        const { pontos, lesoes, modificadores } = this.agente;

        // Só entram as lesões deste atributo que ainda tiram pontos.
        const perdas = lesoes
            .filter((lesao) => lesao.atributo === atributo)
            .map((lesao) => ({
                origem: NOME_LESAO[lesao.grau],
                valor: obterEfeitoLesao(lesao).pontos,
            }))
            .filter(({ valor }) => valor !== 0);

        return montarConta({
            alvo: { numero: NumeroAgenteEnum.ATRIBUTO, atributo },
            base: [{ origem: "Pontos", valor: pontos[atributo] }, ...perdas],
            ...modificadores,
        });
    }

    /** Dados do teste = 1 + atributo ÷ 2. De 0 para baixo, é o próprio atributo. */
    calcularDados(atributo: AtributoEnum): number {
        const valor = this.calcularValor(atributo).total;

        if (valor < 1) return valor;

        return 1 + Math.floor(valor / 2);
    }

    /** Quantos pontos o jogador já distribuiu. */
    contarPontosUsados(): number {
        const { pontos } = this.agente;

        return ATRIBUTOS.reduce((soma, atributo) => soma + pontos[atributo], 0);
    }

    /** Quantos pontos ele tem para distribuir, e de onde vem cada um. */
    calcularPontosDisponiveis(origem: OrigemPontos): Conta {
        const parcelas = [
            { origem: "1 em cada atributo", valor: ATRIBUTOS.length },
            { origem: "Pontos livres da criação", valor: PONTOS_LIVRES_CRIACAO },
            { origem: "Classe", valor: origem.classe },
            { origem: "Treinamento", valor: origem.treinamento },
            { origem: "Instrutor de Esquadrão", valor: origem.instrutor },
            { origem: "Níveis", valor: calcularPontosAtributo(origem.nivel) },
            { origem: "Maestria", valor: origem.temMaestria ? -CUSTO_MAESTRIA : 0 },
        ];

        return montarContaLivre(parcelas.filter(({ valor }) => valor !== 0));
    }

    /** Os atributos em que o jogador pôs mais de 6 pontos. */
    listarAcimaTeto(): readonly AtributoEnum[] {
        const { pontos } = this.agente;

        return ATRIBUTOS.filter((atributo) => pontos[atributo] > TETO_ATRIBUTO);
    }
}
