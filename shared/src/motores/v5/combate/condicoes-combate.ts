import type { CondicaoEnum } from "../enums";
import { CONDICOES } from "../estado";
import type { AgenteCondicaoDto as CondicaoFicha } from "../gravacao/gravacao.dtos";

// Uma condição como o combate a mostra, seja da ficha de um agente ou de quem não tem ficha.
export interface CondicaoCombate {
    readonly nome: string;
    readonly condicao: CondicaoEnum;

    // Fins de turno que faltam. Com `null`, ela fica até alguém tirar.
    readonly rodadasRestantes: number | null;

    // Na 5.0.0 ninguém perde o turno sozinho: o site avisa, e a mesa decide.
    readonly perdeTurno: boolean;

    readonly acumulos?: number;
    readonly faces?: number;
}

// O que o combate lê de uma condição da ficha.
export type CondicaoLida = Pick<CondicaoFicha, "condicao" | "turnos" | "acumulos" | "faces">;

// O que o alvo já sofre de uma condição de dano.
export interface CondicaoAcumulada {
    readonly acumulos: number;

    // As faces do dado de cada acúmulo.
    readonly faces: number;

    readonly turnos: number;
}

// A condição de dano que um golpe traz.
export interface AcumuloNovo {
    readonly faces: number;
    readonly turnos: number;

    // O máximo de acúmulos de quem causa: o Intelecto dele ou, com o Dilacerar, a Força.
    readonly maximo: number;

    // Só no Corroído, que a ficha separa pelo tipo do golpe: os acúmulos que o alvo já tem por
    // golpes de outro tipo. Eles contam para o mesmo máximo.
    readonly emOutroTipo?: number;
}

// O que conta turnos no combate.
interface ComRodadas {
    readonly rodadasRestantes: number | null;
}

/** Monta uma condição da ficha para o combate, com o nome do livro. */
export function montarCondicaoCombate(
    { acumulos, condicao, faces, turnos }: CondicaoLida,
): CondicaoCombate {
    return {
        nome: CONDICOES[condicao].nome,
        condicao,
        rodadasRestantes: turnos ?? null,
        perdeTurno: false,
        ...(acumulos === undefined ? {} : { acumulos }),
        ...(faces === undefined ? {} : { faces }),
    };
}

/**
 * Mais um acúmulo, com o prazo renovado. No máximo, só o prazo renova, e ele nunca encurta. Devolve
 * `null` quando nada entra.
 *
 * Livro: "Cada acerto aplica +1 acúmulo", "3 turnos, renovados a cada novo acúmulo".
 */
export function acumularCondicao(
    atual: CondicaoAcumulada | null, { emOutroTipo = 0, faces, maximo, turnos }: AcumuloNovo,
): CondicaoAcumulada | null {
    const cabe = (atual?.acumulos ?? 0) + emOutroTipo < maximo;

    if (!atual) return cabe ? { acumulos: 1, faces, turnos } : null;

    const prazo = Math.max(atual.turnos, turnos);

    if (!cabe) return { ...atual, turnos: prazo };

    return { acumulos: atual.acumulos + 1, faces, turnos: prazo };
}

/**
 * O fim do turno de quem não tem ficha: cada condição com tempo conta um, e a que chega ao fim sai.
 */
export function contarTurnoCondicoes<TCondicao extends ComRodadas>(
    condicoes: readonly TCondicao[],
): { readonly condicoes: readonly TCondicao[]; readonly expiradas: readonly TCondicao[] } {
    const ficam: TCondicao[] = [];
    const expiradas: TCondicao[] = [];

    for (const condicao of condicoes) {
        const { rodadasRestantes } = condicao;

        if (rodadasRestantes === null) ficam.push(condicao);
        else if (rodadasRestantes <= 1) expiradas.push(condicao);
        else ficam.push({ ...condicao, rodadasRestantes: rodadasRestantes - 1 });
    }

    return { condicoes: ficam, expiradas };
}
