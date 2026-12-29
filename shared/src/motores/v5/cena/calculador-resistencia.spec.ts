import { describe, expect, it } from "vitest";

import {
    CalculadorResistencia, lerTesteResistencia, podeForcar,
} from "./calculador-resistencia";

const cena = new CalculadorResistencia({ objetivo: 6, prazo: 3 });
const rodada = { rodada: 1, progresso: 2, dificuldade: 15 };

describe("CalculadorResistencia — livro, Cena de Resistência", () => {
    it("o crítico dá 2 de Progresso, e o sucesso dá 1", () => {
        expect(cena.fecharRodada({ ...rodada, resultados: ["CRITICO", "SUCESSO", "OUTRA_ACAO"] }))
            .toEqual({ progresso: 5, dificuldade: 15, situacao: "SEGUE" });
    });

    it("a Pressão sobe a dificuldade quando metade do grupo falha", () => {
        const resultados = ["FALHA", "SUCESSO", "OUTRA_ACAO"] as const;

        expect(cena.fecharRodada({ ...rodada, resultados }).dificuldade).toBe(15);
        expect(cena.fecharRodada({ ...rodada, resultados: ["FALHA", "SUCESSO"] }).dificuldade)
            .toBe(17);
        expect(cena.fecharRodada({ ...rodada, resultados: [] }).dificuldade).toBe(15);
    });

    it("chegar ao Objetivo na última rodada conta", () => {
        const ultima = { ...rodada, rodada: 3 };

        expect(cena.fecharRodada({ ...ultima, resultados: ["SUCESSO"] }).situacao)
            .toBe("PRAZO_ACABOU");
        expect(cena.fecharRodada({ ...ultima, progresso: 5, resultados: ["SUCESSO"] }).situacao)
            .toBe("CONSEGUIU");
    });

    it("o crítico abaixo da dificuldade é uma falha", () => {
        expect(lerTesteResistencia({ resultado: 14, dt: 15, critico: true })).toBe("FALHA");
        expect(lerTesteResistencia({ resultado: 15, dt: 15, critico: true })).toBe("CRITICO");
    });

    it("só se Força ao falhar por até 5, uma vez por cena", () => {
        expect([15, 14, 10, 9].map((resultado) => podeForcar({ resultado, dt: 15 })))
            .toEqual([false, true, true, false]);
        expect(podeForcar({ resultado: 14, dt: 15 }, true)).toBe(false);
    });
});
