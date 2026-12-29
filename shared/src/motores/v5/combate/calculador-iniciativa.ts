import type {
    BaseAgente, ContaDto as Conta, FormulaDto as Formula,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum } from "../enums";

const FACES_INICIATIVA = 6;

// Calcula a Iniciativa de um agente: quantos dados ele rola, quantos pode rolar de novo e o que
// soma no fim. A ordem da rodada está em `ordem-rodada.ts`.
//
// Livro: "Combate: Iniciativa e Reações".
export class CalculadorIniciativa {
    constructor(private readonly agente: BaseAgente) {}

    /** Dados = Destreza + dados de outras fontes, em D6. A Destreza negativa conta como 0. */
    calcularDados(): Conta {
        const destreza = Math.max(0, this.agente.atributos[AtributoEnum.DESTREZA]);
        const parcelas = [{ origem: "Destreza", valor: destreza }];

        return this.agente.montarConta(NumeroAgenteEnum.DADOS_INICIATIVA, parcelas);
    }

    /** O que soma depois dos dados. Só vem de bônus. */
    calcularValor(): Conta {
        return this.agente.montarConta(NumeroAgenteEnum.VALOR_INICIATIVA, []);
    }

    /** Os dados que ele pode rolar de novo, uma vez cada: até os Sentidos. */
    contarRerolagens(): number {
        const sentidos = this.agente.atributos[AtributoEnum.SENTIDOS];

        return limitarRerolagens(this.calcularDados().total, sentidos);
    }

    /** O que ele rola: os dados em D6 mais o valor. */
    montarFormula(): Formula {
        const quantidade = Math.max(0, this.calcularDados().total);

        return {
            dados: [{ quantidade, faces: FACES_INICIATIVA }], fixo: this.calcularValor().total,
        };
    }

    /** Com Destreza 0 ou negativa, ele age no fim da rodada, mesmo com dados de outras fontes. */
    ageNoFim(): boolean {
        return ficaNoFim(this.agente.atributos[AtributoEnum.DESTREZA]);
    }
}

/** Rerolagens = Sentidos, sem passar dos dados rolados nem ficar abaixo de 0. */
export function limitarRerolagens(dados: number, sentidos: number): number {
    return Math.max(0, Math.min(dados, sentidos));
}

export function ficaNoFim(destreza: number): boolean {
    return destreza <= 0;
}
