import { describe, expect, it } from "vitest";

import { RitmoPerseguicaoEnum } from "../enums";
import {
    avancarPerseguidor, CalculadorPerseguicao, contarCasas, podeEsconder,
} from "./calculador-perseguicao";

const { DESESPERADO, NORMAL } = RitmoPerseguicaoEnum;

describe("contarCasas — livro, Ritmo e Manobras de Perseguição", () => {
    it("o ritmo diz as casas do sucesso e da falha, e o crítico dá mais 1", () => {
        expect([NORMAL, DESESPERADO].map((ritmo) => [
            contarCasas({ ritmo, passou: true }),
            contarCasas({ ritmo, passou: false }),
            contarCasas({ ritmo, passou: true, critico: true }),
        ])).toEqual([[2, 1, 3], [3, 0, 4]]);
    });

    it("o Segundo Fôlego anda 1 casa, só no Desesperado", () => {
        const falha = { passou: false, segundoFolego: true };

        expect(contarCasas({ ...falha, ritmo: DESESPERADO })).toBe(1);
        expect(contarCasas({ ...falha, ritmo: NORMAL })).toBe(1);
    });

    it("diante do Medo, quem falha não anda, nem com ajuda", () => {
        expect(contarCasas({ ritmo: NORMAL, passou: false, dianteMedo: true, extras: 1 })).toBe(0);
    });
});

describe("CalculadorPerseguicao — livro, Cena de Perseguição", () => {
    const trilha = new CalculadorPerseguicao({ ultimaCasa: 8, casasMedo: [3, 6] });

    it("para antes da casa de Medo, e entra nela depois de vencer o teste", () => {
        expect(trilha.andarAgente(1, 3)).toEqual({ posicao: 2, escapou: false });
        expect(trilha.andarAgente(2, 2, true)).toEqual({ posicao: 4, escapou: false });
        expect(trilha.andarAgente(2, 5, true)).toEqual({ posicao: 5, escapou: false });
    });

    it("escapa quem passa da última casa", () => {
        expect(trilha.andarAgente(6, 2)).toEqual({ posicao: 8, escapou: false });
        expect(trilha.andarAgente(7, 3)).toEqual({ posicao: 9, escapou: true });
    });

    it("na Caça, a presa anda o passo, e cada Atrapalhar tira 1 casa", () => {
        expect(trilha.andarPresa({ posicao: 4, passo: 3, atrapalharam: 1 }).posicao).toBe(6);
        expect(trilha.andarPresa({ posicao: 7, passo: 2 }).escapou).toBe(true);
    });

    it("quem persegue para na casa do primeiro que alcançar", () => {
        const agentes = [5, 3, 1];

        expect(avancarPerseguidor({ posicao: 2, passo: 3, agentes }))
            .toEqual({ posicao: 3, alcancou: true });
        expect(avancarPerseguidor({ posicao: 2, passo: 3, atrapalharam: 3, agentes }))
            .toEqual({ posicao: 2, alcancou: false });
    });

    it("dá para se esconder a 2 casas, e na mesma vez só com o Gatuno", () => {
        const esconderijo = { posicao: 5, perseguidor: 3 };

        expect(podeEsconder(esconderijo)).toBe(true);
        expect(podeEsconder({ ...esconderijo, perseguidor: 4 })).toBe(false);
        expect(podeEsconder({ ...esconderijo, acabouChegar: true })).toBe(false);
        expect(podeEsconder({ ...esconderijo, acabouChegar: true, gatuno: true })).toBe(true);
    });
});
