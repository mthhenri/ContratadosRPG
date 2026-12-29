import { SAUDE_POR_CLASSE } from "../classes";
import {
    dividirParaBaixo, montarConta, somarParcelas, type BaseAgente, type ContaDto as Conta,
    type ParcelaDto as Parcela,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum, type ClasseEnum } from "../enums";
import { montarParcelaNivel } from "./parcela-nivel";

// O que corta o limite de gasto agora.
export interface CortesGasto {
    // O maior corte entre os Medos e Traumas com o gatilho presente, em número positivo.
    readonly corteSanidade?: number;

    // Quantas penalidades Ofegante a Energia negativa deu.
    readonly ofegantes?: number;
}

// Até onde cada corte pode levar o limite de gasto.
const LIMITE_MINIMO_SANIDADE = 2;
const LIMITE_MINIMO_OFEGANTE = 1;

// Calcula a Energia do agente: a máxima, quanto ele pode gastar por rodada e as faixas de Energia
// negativa. O que cada penalidade faz está em `penalidades.ts`.
//
// Livro: "Energia e Limites de Energia", "Limite de Gasto" e "Energia Negativa".
export class CalculadorEnergia {
    constructor(private readonly agente: BaseAgente, private readonly classe: ClasseEnum) {}

    /**
     * Energia máxima = Base da classe + DES × 2 + Nível × (Progressão da classe + DES ÷ 3), menos o
     * que os Fragmentos tiram.
     */
    calcularMaxima(custoFragmentos = 0): Conta {
        const parcelas = this.listarParcelas();

        // Os Fragmentos param no piso. Bônus e ajuste na mão vêm depois e podem passar dele.
        const sobra = Math.max(0, somarParcelas(parcelas) - this.calcularPiso());
        const tirado = Math.min(custoFragmentos, sobra);

        if (tirado > 0) parcelas.push({ origem: "Fragmentos", valor: -tirado });

        return this.agente.montarConta(NumeroAgenteEnum.ENERGIA_MAXIMA, parcelas);
    }

    /** A Energia que a regra dá, sem Fragmentos, bônus nem ajuste. A Anomalia compara com ela. */
    calcularSemFragmentos(): number {
        return somarParcelas(this.listarParcelas());
    }

    /** Piso = Nível ÷ 2 + 1. Os Fragmentos não levam a Energia máxima abaixo dele. */
    calcularPiso(): number {
        return dividirParaBaixo(this.agente.nivel, 2) + 1;
    }

    /** Limite de gasto por rodada = 2 + Nível + bônus − cortes, e o ajuste na mão por cima. */
    calcularLimiteGasto({ corteSanidade = 0, ofegantes = 0 }: CortesGasto = {}): Conta {
        const { nivel, modificadores } = this.agente;
        const alvo = { numero: NumeroAgenteEnum.LIMITE_GASTO };

        const inteiro = montarConta({
            alvo,
            base: [{ origem: "Base", valor: 2 }, { origem: "Nível", valor: nivel }],
            bonus: modificadores.bonus,
        });

        // Cada corte parte do que sobrou do anterior e para no mínimo dele.
        const cortes = [
            { origem: "Medo ou Trauma", corte: corteSanidade, minimo: LIMITE_MINIMO_SANIDADE },
            { origem: "Ofegante", corte: ofegantes, minimo: LIMITE_MINIMO_OFEGANTE },
        ];
        const parcelas = [...inteiro.parcelas];

        for (const { origem, corte, minimo } of cortes) {
            const sobra = Math.max(0, somarParcelas(parcelas) - minimo);
            const tirado = Math.min(corte, sobra);

            if (tirado > 0) parcelas.push({ origem, valor: -tirado });
        }

        return montarConta({ alvo, base: parcelas, ajustes: modificadores.ajustes });
    }

    /** Faixa de Energia negativa = 2 + Nível. O que muda o limite de gasto não mexe nela. */
    calcularFaixaNegativa(): number {
        return 2 + this.agente.nivel;
    }

    /** Quantas faixas de Energia negativa ele completou. Cada uma traz uma penalidade. */
    contarFaixasNegativas(energiaAtual: number): number {
        if (energiaAtual >= 0) return 0;

        return dividirParaBaixo(-energiaAtual, this.calcularFaixaNegativa());
    }

    /** As parcelas da classe, da Destreza e do Nível. */
    private listarParcelas(): Parcela[] {
        const { nivel, atributos } = this.agente;
        const { energiaBase, energiaProgressao } = SAUDE_POR_CLASSE[this.classe];
        const destreza = atributos[AtributoEnum.DESTREZA];

        // A divisão vai para baixo antes de multiplicar pelos Níveis.
        const destrezaPorNivel = dividirParaBaixo(destreza, 3);

        return [
            { origem: "Base da classe", valor: energiaBase },
            { origem: "Destreza", valor: destreza * 2, detalhe: `${destreza} × 2` },
            montarParcelaNivel("Progressão da classe", nivel, energiaProgressao),
            montarParcelaNivel("Destreza por Nível", nivel, destrezaPorNivel),
        ];
    }
}
