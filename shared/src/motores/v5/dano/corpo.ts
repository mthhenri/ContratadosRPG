import type { Atributos } from "../atributos";
import {
    somarFormulas, subirDegraus, type FormulaDto as Formula,
    type ParcelaFormulaDto as ParcelaFormula,
} from "../comum";
import { FISICO_IMPACTO } from "../equipamento";
import type { DanoAtaque } from "./golpe";

// O corpo do agente como arma: o soco e a base do Acessório de Combate.
//
// Livro: "Corpo e Pontuação Corporal".

// Um soco e o que soma nele.
export interface Soco {
    readonly atributos: Atributos;

    // Dano que vem das habilidades e da situação.
    readonly parcelasDano?: readonly ParcelaFormula[];

    // Degraus que o dado sobe (Adrenalina).
    readonly degraus?: number;
}

// O dado de cada faixa: 2 a 3, 4 a 5, e assim por diante, até 12.
const FACES_FAIXA: readonly number[] = [3, 4, 6, 8, 10, 12];

/** Pontuação Corporal = Força + Vigor. */
export function calcularPontuacaoCorporal({ FORCA, VIGOR }: Atributos): number {
    return FORCA + VIGOR;
}

/** Dano do Corpo, pela Pontuação Corporal. Com 1 ou menos, não há dado. */
export function calcularDanoCorpo(pontuacao: number): Formula {
    if (pontuacao < 0) return { dados: [], fixo: 0 };
    if (pontuacao <= 1) return { dados: [], fixo: 1 };
    if (pontuacao >= 13) return { dados: [{ quantidade: 1, faces: 12 }], fixo: 3 };

    const faces = FACES_FAIXA[Math.floor(pontuacao / 2) - 1];

    return { dados: [{ quantidade: 1, faces }], fixo: 0 };
}

/** Dano do soco = o do Corpo + o que vem de fora. O soco não soma atributo. */
export function calcularDanoSoco({ atributos, parcelasDano = [], degraus = 0 }: Soco): DanoAtaque {
    const { dados, fixo } = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));

    const corpo = {
        origem: "Corpo",
        dados: dados.map(({ quantidade, faces }) =>
            ({ quantidade, faces: subirDegraus(faces, degraus) })),
        fixo,
    };

    return {
        formula: somarFormulas([corpo, ...parcelasDano]),
        tipo: FISICO_IMPACTO,
        troca: null,
        base: { quantidade: 1, faces: dados[0]?.faces ?? 3 },
    };
}
