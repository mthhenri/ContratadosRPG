import { describe, expect, it } from "vitest";

import { estaMachucada, lerFase } from "./fases";

describe("lerFase — Guia, Quando 0 Não é o Fim", () => {
    const ler = (atual: number) => lerFase({ atual, maxima: 800, fases: 2 });

    it("o dano que sobra da primeira fase passa para a segunda", () => {
        // Restam 30 na primeira, mais os 400 da segunda. Ela sofre 50.
        expect(ler(430)).toEqual({ numero: 1, atual: 30, maxima: 400 });
        expect(ler(430 - 50)).toEqual({ numero: 2, atual: 380, maxima: 400 });
    });

    it("começa inteira na primeira e termina vazia na última", () => {
        expect(ler(800)).toEqual({ numero: 1, atual: 400, maxima: 400 });
        expect(ler(400)).toEqual({ numero: 2, atual: 400, maxima: 400 });
        expect(ler(0)).toEqual({ numero: 2, atual: 0, maxima: 400 });
    });

    it("divide para baixo: 555 em duas fases de 277", () => {
        expect(lerFase({ atual: 555, maxima: 555, fases: 2 }))
            .toEqual({ numero: 1, atual: 277, maxima: 277 });
    });

    it("com uma fase só, é a Vida inteira", () => {
        expect(lerFase({ atual: 90, maxima: 100, fases: 1 }))
            .toEqual({ numero: 1, atual: 90, maxima: 100 });
    });
});

describe("estaMachucada — Guia, Zerando a Vida", () => {
    it("é menos da metade: com a metade exata, ainda não", () => {
        expect(estaMachucada(50, 100)).toBe(false);
        expect(estaMachucada(49, 100)).toBe(true);
        expect(estaMachucada(50, 101)).toBe(true);
    });
});
