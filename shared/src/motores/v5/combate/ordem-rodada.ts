import { ficaNoFim } from "./calculador-iniciativa";

// Quem entra na ordem da rodada, com os dados já rolados e somados.
export interface Participante {
    readonly id: string;
    readonly destreza: number;
    readonly resultado: number;
    readonly ehJogador: boolean;
}

/**
 * Ordena a rodada. Quem tem Destreza 0 ou negativa vai para o fim. Depois contam o resultado, a
 * Destreza e, entre um jogador e outro ser, o jogador. Dois jogadores ainda empatados ficam na
 * ordem em que chegaram, e a mesa decide.
 */
export function ordenarRodada(participantes: readonly Participante[]): readonly Participante[] {
    return [...participantes].sort((primeiro, segundo) =>
        Number(ficaNoFim(primeiro.destreza)) - Number(ficaNoFim(segundo.destreza))
        || segundo.resultado - primeiro.resultado
        || segundo.destreza - primeiro.destreza
        || Number(segundo.ehJogador) - Number(primeiro.ehJogador));
}

/** Se a regra não separa os dois, e a ordem entre eles é da mesa. */
export function estaoEmpatados(primeiro: Participante, segundo: Participante): boolean {
    return primeiro.resultado === segundo.resultado
        && primeiro.destreza === segundo.destreza
        && primeiro.ehJogador === segundo.ehJogador;
}
