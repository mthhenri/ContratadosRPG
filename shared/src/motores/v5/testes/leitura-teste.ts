import { CriterioRolagemEnum } from "../enums";

// O crítico soma isto no resultado do teste. Livro: "Crítico".
const BONUS_CRITICO = 2;

// Os D20 de um teste: quantos rolar e qual deles vale.
export interface RolagemTeste {
    readonly quantidade: number;
    readonly criterio: CriterioRolagemEnum;
}

// Um teste que já saiu, para ler o resultado.
export interface EntradaLeitura {
    readonly rolados: readonly number[];
    readonly criterio: CriterioRolagemEnum;
    readonly valorFixo: number;

    // Margem de crítico. 1 é só o 20.
    readonly margemCritico?: number;
}

export interface TesteLido {
    // O dado que vale.
    readonly dado: number;

    readonly critico: boolean;
    readonly total: number;
}

// Estas contas valem para agente, civil, NPC e criatura, e por isso não pedem a ficha.

/** Com 1 dado ou mais, vale o maior. De 0 para baixo, rola 2 − dados e vale o pior. */
export function montarRolagemTeste(dados: number): RolagemTeste {
    if (dados >= 1) return { quantidade: dados, criterio: CriterioRolagemEnum.MAIOR };

    return { quantidade: 2 - dados, criterio: CriterioRolagemEnum.PIOR };
}

/** Resultado = dado que vale + valor fixo, e + 2 no crítico. Crítico = dado na margem. */
export function lerTeste(
    { rolados, criterio, valorFixo, margemCritico = 1 }: EntradaLeitura,
): TesteLido {
    const dado = criterio === CriterioRolagemEnum.MAIOR
        ? Math.max(...rolados)
        : Math.min(...rolados);

    // O dado que vale decide: no pior dado, um 20 sozinho não basta.
    const critico = dado > 20 - margemCritico;
    const bonus = critico ? BONUS_CRITICO : 0;

    return { dado, critico, total: dado + bonus + valorFixo };
}
