import {
    dividirParaBaixo, montarConta, somarParcelas, type BaseAgente, type ContaDto as Conta,
    type ParcelaDto as Parcela,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum } from "../enums";

const ALVO = { numero: NumeroAgenteEnum.DESLOCAMENTO };

// O que corta o deslocamento pela metade agora.
export interface EntradaDeslocamento {
    readonly lento?: boolean;

    // Furtivo, sem a habilidade Passos Furtivos.
    readonly furtivo?: boolean;
}

// Calcula quantos metros o agente anda com uma ação de movimento.
//
// Livro: "Deslocamento", "Entrar em Furtivo" e a condição Lento.
export class CalculadorDeslocamento {
    constructor(private readonly agente: BaseAgente) {}

    /** Metros = (Destreza + bônus) ÷ 2 se Lento, ÷ 2 se Furtivo, e o ajuste na mão por cima. */
    calcularMetros({ lento, furtivo }: EntradaDeslocamento = {}): Conta {
        const parcelas = [...this.calcularInteiro().parcelas];

        // Cada corte parte do que sobrou do anterior.
        if (lento) parcelas.push(this.cortarMetade("Lento", parcelas));
        if (furtivo) parcelas.push(this.cortarMetade("Furtivo", parcelas));

        return montarConta({
            alvo: ALVO, base: parcelas, ajustes: this.agente.modificadores.ajustes,
        });
    }

    /** O deslocamento antes dos cortes. As penalidades não o deixam abaixo de 0. */
    private calcularInteiro(): Conta {
        return montarConta({
            alvo: ALVO,
            base: [{ origem: "Destreza", valor: this.obterMetrosDestreza() }],
            bonus: this.agente.modificadores.bonus,
            minimo: 0,
        });
    }

    /** A tabela do livro: 8 m com Destreza 0 ou menos, 9 m de 1 a 4 e 10 m de 5 para cima. */
    private obterMetrosDestreza(): number {
        const destreza = this.agente.atributos[AtributoEnum.DESTREZA];

        if (destreza <= 0) return 8;
        if (destreza <= 4) return 9;

        return 10;
    }

    /** O que sai da conta para ela cair pela metade, para baixo. */
    private cortarMetade(origem: string, parcelas: readonly Parcela[]): Parcela {
        const total = somarParcelas(parcelas);

        return { origem, valor: dividirParaBaixo(total, 2) - total };
    }
}
