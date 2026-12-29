import type { TesteCena } from "./teste-cena";

// O que cada agente fez na rodada.
export type ResultadoResistencia = "CRITICO" | "SUCESSO" | "FALHA" | "OUTRA_ACAO";

// O que o Mestre diz ao abrir a cena.
export interface CenaResistencia {
    readonly objetivo: number;

    // Rodadas que o grupo tem.
    readonly prazo: number;
}

// Uma rodada que está acabando.
export interface RodadaResistencia {
    // A partir de 1.
    readonly rodada: number;

    readonly progresso: number;
    readonly dificuldade: number;

    // Um por agente do grupo. Quem Forçou entra como sucesso.
    readonly resultados: readonly ResultadoResistencia[];
}

export interface RodadaFechada {
    readonly progresso: number;
    readonly dificuldade: number;
    readonly situacao: "SEGUE" | "CONSEGUIU" | "PRAZO_ACABOU";
}

// O que a dificuldade sobe quando metade do grupo ou mais falha.
const PRESSAO = 2;

const FALTA_MAXIMA_FORCAR = 5;

// Energia para transformar uma falha em sucesso, uma vez por cena.
export const CUSTO_FORCAR = 3;

const PROGRESSO: Readonly<Record<ResultadoResistencia, number>> = {
    CRITICO: 2, SUCESSO: 1, FALHA: 0, OUTRA_ACAO: 0,
};

// Calcula o Progresso, a Pressão e o fim de uma Cena de Resistência.
//
// Livro: "Cena de Resistência".
export class CalculadorResistencia {
    constructor(private readonly cena: CenaResistencia) {}

    /** Fecha a rodada: soma o Progresso, aplica a Pressão e diz se a cena acabou. */
    fecharRodada({ dificuldade, progresso, resultados, rodada }: RodadaResistencia): RodadaFechada {
        const novo = resultados.reduce((soma, tipo) => soma + PROGRESSO[tipo], progresso);

        return {
            progresso: novo,
            dificuldade: dificuldade + (temPressao(resultados) ? PRESSAO : 0),
            situacao: this.obterSituacao(novo, rodada),
        };
    }

    /** O Objetivo vem antes do Prazo quando os dois chegam juntos. */
    private obterSituacao(progresso: number, rodada: number): RodadaFechada["situacao"] {
        const { objetivo, prazo } = this.cena;

        if (progresso >= objetivo) return "CONSEGUIU";

        return rodada >= prazo ? "PRAZO_ACABOU" : "SEGUE";
    }
}

/** Como o teste conta para o Progresso. O crítico abaixo da dificuldade é uma falha. */
export function lerTesteResistencia(
    { critico, dt, resultado }: TesteCena,
): ResultadoResistencia {
    if (resultado < dt) return "FALHA";

    return critico ? "CRITICO" : "SUCESSO";
}

/** Só se Força ao falhar por 5 ou menos, e uma vez por cena. */
export function podeForcar({ dt, resultado }: TesteCena, jaForcou = false): boolean {
    const falta = dt - resultado;

    return !jaForcou && falta > 0 && falta <= FALTA_MAXIMA_FORCAR;
}

/** Há Pressão quando metade do grupo ou mais falha. */
function temPressao(resultados: readonly ResultadoResistencia[]): boolean {
    const falhas = resultados.filter((tipo) => tipo === "FALHA").length;

    return falhas > 0 && falhas * 2 >= resultados.length;
}
