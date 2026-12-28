import { describe, expect, it } from "vitest";

import {
    calcularMaximo, calcularMedia, calcularMinimo, criarParcelaDados, criarParcelaFixa,
    escreverFormula, somarFormulas, subirDegraus,
} from "./formula";

describe("fórmulas — livro, Crítico e Dados e Dificuldade", () => {
    it("dá 46 no crítico do livro: 1D10 + 3D6 + 18", () => {
        const formula = somarFormulas([
            criarParcelaDados("Arma", 1, 10), criarParcelaDados("Calibre", 3, 6),
            criarParcelaFixa("Instável", 18),
        ]);
        expect(calcularMaximo(formula)).toBe(46);
        expect(calcularMinimo(formula)).toBe(22);
        expect(calcularMedia(formula)).toBe(34);
        expect(escreverFormula(formula)).toBe("1D10 + 3D6 + 18");
    });

    it("junta dados iguais e não rola quantidade 0", () => {
        const formula = somarFormulas([
            criarParcelaDados("Base", 2, 6), criarParcelaDados("Reforçada", 1, 6),
            criarParcelaDados("Nada", 0, 8), criarParcelaFixa("Força", -1),
        ]);
        expect(escreverFormula(formula)).toBe("3D6 − 1");
        expect(escreverFormula({ dados: [], fixo: 0 })).toBe("0");
    });

    it("sobe a escada até o D12 e desce até o D3", () => {
        expect(subirDegraus(6, 2)).toBe(10);
        expect(subirDegraus(10, 2)).toBe(12);
        expect(subirDegraus(4, -3)).toBe(3);
        expect(() => subirDegraus(20, 1)).toThrow(RangeError);
    });
});
