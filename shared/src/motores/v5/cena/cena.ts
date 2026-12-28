import { CenaTipoEnum } from "../../../enums";

/**
 * Se a cena corre em rodadas, com ordem de turnos. Fonte: `docs/core/sistema-v5.0.0.md`, "Combate:
 * Iniciativa e Reações", "Cena Furtiva", "Cena de Perseguição" e "Cena de Resistência". A
 * Investigação é a única sem rodadas.
 */
export function cenaTemIniciativa(tipo: CenaTipoEnum): boolean {
    return tipo !== CenaTipoEnum.INVESTIGACAO;
}
