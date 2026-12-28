import type { FormulaDto } from "../comum";

const FACES_POR_FAIXA: readonly number[] = [3, 4, 6, 8, 10, 12];

/**
 * Dano do Corpo pela Pontuação Corporal (Força + Vigor).
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Corpo e Pontuação Corporal".
 */
export function calcularDanoCorpo(pontuacaoCorporal: number): FormulaDto {
    if (pontuacaoCorporal < 0) return { dados: [], fixo: 0 };
    if (pontuacaoCorporal <= 1) return { dados: [], fixo: 1 };
    if (pontuacaoCorporal >= 13) return { dados: [{ quantidade: 1, faces: 12 }], fixo: 3 };
    const faces = FACES_POR_FAIXA[Math.floor(pontuacaoCorporal / 2) - 1];
    return { dados: [{ quantidade: 1, faces }], fixo: 0 };
}
