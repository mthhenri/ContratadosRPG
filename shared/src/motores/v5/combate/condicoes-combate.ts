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
