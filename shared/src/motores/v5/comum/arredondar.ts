/**
 * Divisão da 5.0.0: o resultado vai sempre para baixo, também com número negativo (−1 ÷ 2 = −1).
 * Quem tem mínimo ou arredonda para cima diz isso na própria conta.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Cálculos".
 */
export function dividirParaBaixo(valor: number, divisor: number): number {
    return Math.floor(valor / divisor);
}

/** Peso tem uma casa decimal; a conta em ponto flutuante não pode criar 0,1 que não existe. */
export function normalizarPeso(peso: number): number {
    return Math.round(peso * 10) / 10;
}
