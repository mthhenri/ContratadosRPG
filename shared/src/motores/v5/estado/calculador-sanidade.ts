import { ATRIBUTOS } from "../atributos/atributos.dados";
import {
    montarConta, type BaseAgente, type BonusDto as Bonus, type ContaDto as Conta,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum, type PesoCenaEnum } from "../enums";
import { PESOS_CENA } from "./sanidade.dados";

// Um Medo ou um Trauma.
export interface MarcaSanidade {
    readonly id: string;
    readonly tipo: "MEDO" | "TRAUMA";
    readonly gatilho: string;
    readonly peso: PesoCenaEnum;

    // Diante do gatilho agora.
    readonly presente?: boolean;

    // Trauma tratado na Base: perde o corte e mantém o dado.
    readonly tratado?: boolean;

    // O Inalador suprime só o dado. O Calmante e a Ampola, tudo.
    readonly suprimido?: "DADO" | "TUDO";
}

// O que o agente carrega e o que está diante dele.
export interface EntradaSanidade {
    readonly marcas: readonly MarcaSanidade[];

    // Diante do gatilho da Fobia da Cicatriz.
    readonly fobiaPresente?: boolean;

    readonly ehExperimento?: boolean;
}

// O que os gatilhos presentes tiram do agente.
export interface EfeitoSanidade {
    // Dados perdidos em todo teste, em número negativo ou 0.
    readonly dados: number;

    // Corte no limite de gasto, em número positivo.
    readonly corte: number;
}

// Mais gatilhos que isto não tiram mais dados.
const GATILHOS_MAXIMOS = 2;

// Calcula o que os Medos e Traumas tiram do agente e quantos Traumas ele suporta.
//
// Livro: "Medo", "Trauma", "Vários Gatilhos", "A Cicatriz e a Sanidade" e "Subclasse:
// Experimentos".
export class CalculadorSanidade {
    constructor(private readonly agente: EntradaSanidade) {}

    /** Dados = −1 por gatilho presente, até −2. Corte = o maior entre os presentes. */
    calcularEfeito(): EfeitoSanidade {
        const { marcas, fobiaPresente, ehExperimento } = this.agente;

        const presentes = marcas.filter((marca) => marca.presente && marca.suprimido !== "TUDO");
        const comDado = presentes.filter(({ suprimido }) => suprimido !== "DADO").length;

        // A Fobia conta como um gatilho, sem corte.
        const gatilhos = Math.min(GATILHOS_MAXIMOS, comDado + (fobiaPresente ? 1 : 0));

        // O Experimento perde 1 a mais diante de um Medo ou Trauma. Só a Fobia não basta.
        const extra = ehExperimento && comDado > 0 ? 1 : 0;

        // O Trauma tratado não corta mais o limite de gasto.
        const cortes = presentes
            .filter(({ tratado }) => !tratado)
            .map(({ peso }) => PESOS_CENA[peso].corte);

        return { dados: 0 - gatilhos - extra, corte: Math.max(0, ...cortes) };
    }

    /** Os dados perdidos, em todos os testes. O corte vai para o `CalculadorEnergia`. */
    listarBonus(): readonly Bonus[] {
        const { dados } = this.calcularEfeito();

        if (dados === 0) return [];

        return ATRIBUTOS.map((atributo) => ({
            origem: "Medo ou Trauma",
            valor: dados,
            numero: NumeroAgenteEnum.DADOS_TESTE,
            atributo,
        }));
    }

    /** Quantos Traumas contam para o limite: os não tratados. */
    contarTraumas(): number {
        const { marcas } = this.agente;

        return marcas.filter(({ tipo, tratado }) => tipo === "TRAUMA" && !tratado).length;
    }

    /** Limite de Traumas = Vontade + 1. No Experimento, Vontade − 1. Nunca abaixo de 0. */
    calcularLimiteTraumas({ atributos, modificadores }: BaseAgente): Conta {
        const daRegra = this.agente.ehExperimento
            ? { origem: "Experimento", valor: -1 }
            : { origem: "Base", valor: 1 };

        return montarConta({
            alvo: { numero: NumeroAgenteEnum.LIMITE_TRAUMAS },
            base: [{ origem: "Vontade", valor: atributos[AtributoEnum.VONTADE] }, daRegra],
            bonus: modificadores.bonus,
            ajustes: modificadores.ajustes,
            minimo: 0,
        });
    }
}
