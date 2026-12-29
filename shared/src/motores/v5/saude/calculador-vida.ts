import { SAUDE_POR_CLASSE } from "../classes";
import {
    dividirParaBaixo, filtrarBonus, type BaseAgente, type ContaDto as Conta,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum, type ClasseEnum } from "../enums";
import { montarParcelaNivel } from "./parcela-nivel";

// A Vida que o agente tem agora e a máxima.
export interface VidaAgente {
    readonly vidaAtual: number;
    readonly vidaMaxima: number;
}

/** Machucado = menos da metade da Vida máxima. Na metade exata, ainda não está. */
export function estaMachucado({ vidaAtual, vidaMaxima }: VidaAgente): boolean {
    return vidaAtual * 2 < vidaMaxima;
}

// Calcula a Vida máxima do agente.
//
// Livro: "Vida".
export class CalculadorVida {
    constructor(private readonly agente: BaseAgente, private readonly classe: ClasseEnum) {}

    /** Vida máxima = Base da classe + VIG × 3 + Nível × (Progressão da classe + VIG ÷ 2). */
    calcularMaxima(): Conta {
        const { nivel, atributos, modificadores } = this.agente;
        const { vidaBase, vidaProgressao } = SAUDE_POR_CLASSE[this.classe];
        const vigor = atributos[AtributoEnum.VIGOR];

        // A divisão vai para baixo antes de multiplicar pelos Níveis.
        const vigorPorNivel = dividirParaBaixo(vigor, 2);

        // Bônus que valem uma vez por Nível, como o do Tanque.
        const bonusPorNivel = filtrarBonus(
            { numero: NumeroAgenteEnum.VIDA_POR_NIVEL }, modificadores,
        );

        return this.agente.montarConta(NumeroAgenteEnum.VIDA_MAXIMA, [
            { origem: "Base da classe", valor: vidaBase },
            { origem: "Vigor", valor: vigor * 3, detalhe: `${vigor} × 3` },
            montarParcelaNivel("Progressão da classe", nivel, vidaProgressao),
            montarParcelaNivel("Vigor por Nível", nivel, vigorPorNivel),
            ...bonusPorNivel.map(({ origem, valor }) => montarParcelaNivel(origem, nivel, valor)),
        ]);
    }
}
