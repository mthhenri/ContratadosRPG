import { dividirParaBaixo } from "../comum";

// A Vida de uma criatura que muda de forma ao zerar.
export interface VidaFases {
    // A soma do que resta em todas as fases.
    readonly atual: number;

    readonly maxima: number;
    readonly fases: number;
}

// Em que fase ela está.
export interface FaseCriatura {
    // De 1 até a última.
    readonly numero: number;

    readonly atual: number;
    readonly maxima: number;
}

// A Vida calculada é sempre a total. Guardada inteira, o dano que sobra de uma fase já cai na
// seguinte.
//
// Guia: "Zerando a Vida" e "Quando 0 Não é o Fim".

/** Vida de cada fase = Vida total ÷ fases, para baixo. */
function calcularVidaFase(maxima: number, fases: number): number {
    return dividirParaBaixo(maxima, fases);
}

/** A fase de agora e quanto resta nela. Com 0 de Vida, é a última, vazia. */
export function lerFase({ atual, fases, maxima }: VidaFases): FaseCriatura {
    const porFase = calcularVidaFase(maxima, fases);

    // Quantas fases ainda têm Vida, contando a de agora.
    const restantes = Math.min(fases, Math.max(1, Math.ceil(atual / porFase)));

    return {
        numero: fases - restantes + 1,
        atual: Math.min(porFase, Math.max(0, atual - porFase * (restantes - 1))),
        maxima: porFase,
    };
}

/** Machucada = menos da metade da Vida máxima. É só um marcador, que habilidades usam. */
export function estaMachucada(atual: number, maxima: number): boolean {
    return atual * 2 < maxima;
}
