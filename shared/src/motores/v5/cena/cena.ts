import { TipoCenaEnum } from "../enums";

const SEM_RODADAS: string = TipoCenaEnum.INVESTIGACAO;

/**
 * Se a cena corre em rodadas, com ordem de turnos. A Investigação é a única sem rodadas.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações", "Cena Furtiva", "Cena de
 * Perseguição" e "Cena de Resistência".
 */
export function cenaTemIniciativa(tipo: string): boolean {
    return tipo !== SEM_RODADAS;
}
