import type { BonusDto as Bonus } from "../comum";
import { NumeroAgenteEnum, TipoDanoEnum, type AtributoEnum } from "../enums";

// Mutação do Mutável: sobe um lado e desce o outro.
export type Mutacao =
    | { readonly tipo: "MENTE"; readonly ganho: AtributoEnum; readonly perda: AtributoEnum }
    | { readonly tipo: "CORPO"; readonly ganho: TipoDanoEnum; readonly perda: TipoDanoEnum };

// A Fraqueza a cada tipo de dano. Os que não aparecem não têm nenhuma.
export type Fraquezas = Readonly<Partial<Record<TipoDanoEnum, number>>>;

const MAXIMO_MUTACOES = 3;

// O Mutável, do Experimento Híbrido. Livro: "Experimento Híbrido".

/**
 * Mente dá +1 dado num atributo e tira 1 de outro. Corpo dá resistência de Vigor × 2 a um tipo de
 * dano.
 */
export function listarBonusMutacoes(
    mutacoes: readonly Mutacao[], vigor: number,
): readonly Bonus[] {
    const origem = "Mutável";
    const { DADOS_TESTE, RESISTENCIA_TIPO } = NumeroAgenteEnum;

    return mutacoes.flatMap((mutacao): Bonus[] => {
        if (mutacao.tipo === "CORPO") {
            const valor = calcularForcaCorpo(vigor);

            return [{ origem, valor, numero: RESISTENCIA_TIPO, tipoDano: mutacao.ganho }];
        }

        return [
            { origem, valor: 1, numero: DADOS_TESTE, atributo: mutacao.ganho },
            { origem, valor: -1, numero: DADOS_TESTE, atributo: mutacao.perda },
        ];
    });
}

/** Corpo cria uma Fraqueza de Vigor × 2 ao outro tipo de dano. */
export function calcularFraquezas(mutacoes: readonly Mutacao[], vigor: number): Fraquezas {
    const doCorpo = mutacoes.filter(({ tipo }) => tipo === "CORPO");

    return Object.fromEntries(doCorpo.map(({ perda }) => [perda, calcularForcaCorpo(vigor)]));
}

/** Confere as mutações escolhidas. Devolve os problemas em texto; vazio quando está certo. */
export function conferirMutacoes(mutacoes: readonly Mutacao[]): readonly string[] {
    const problemas: string[] = [];

    if (mutacoes.length > MAXIMO_MUTACOES) {
        problemas.push(`O Mutável escolhe até ${MAXIMO_MUTACOES} mutações.`);
    }

    const alvos = mutacoes.flatMap(({ ganho, perda }): string[] => [ganho, perda]);

    if (new Set(alvos).size < alvos.length) {
        problemas.push("Um atributo ou tipo de dano não recebe mais de uma mutação.");
    }

    const { FISICO, BALISTICO } = TipoDanoEnum;

    const fraquezaProibida = mutacoes.some(({ tipo, perda }) =>
        tipo === "CORPO" && (perda === FISICO || perda === BALISTICO));

    if (fraquezaProibida) problemas.push("A Fraqueza não pode ser a Físico nem a Balístico.");

    return problemas;
}

/** Vigor × 2. Com o Vigor negativo, nem a resistência nem a Fraqueza existem. */
function calcularForcaCorpo(vigor: number): number {
    return Math.max(0, vigor * 2);
}
