import { AlcanceEnum } from "../enums";

// Do que encosta no agente ao mais longe.
const ALCANCES: readonly AlcanceEnum[] = Object.values(AlcanceEnum);

/** Alcance alguns níveis acima (ou abaixo), sem passar das pontas da tabela. */
export function deslocarAlcance(alcance: AlcanceEnum, niveis: number): AlcanceEnum {
    const indice = ALCANCES.indexOf(alcance) + niveis;

    return ALCANCES[Math.min(ALCANCES.length - 1, Math.max(0, indice))];
}

/** O maior dos alcances. Sem nenhum, só o que encosta no agente. */
export function obterMaiorAlcance(alcances: readonly (AlcanceEnum | null)[]): AlcanceEnum {
    const indices = alcances.map((alcance) => (alcance ? ALCANCES.indexOf(alcance) : 0));

    return ALCANCES[Math.max(0, ...indices)];
}
