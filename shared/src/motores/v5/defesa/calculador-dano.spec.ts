import { describe, expect, it } from "vitest";

import { TipoDanoEnum } from "../enums";
import { CalculadorDano, type Golpe, type Protecao } from "./calculador-dano";

const { FISICO, BALISTICO, QUIMICO, MENTAL } = TipoDanoEnum;

// Resistência a dano 5 e Físico 2, como no exemplo do livro.
const EXEMPLO: Protecao = { resistenciaDano: 5, resistencias: { [FISICO]: 2 } };
const NENHUMA: Protecao = { resistenciaDano: 0, resistencias: {} };

/** O que passa de um golpe de um tipo só, ou sem tipo. */
function calcularTotal(
    dano: number, tipo: TipoDanoEnum | undefined, protecao: Protecao, golpe?: Partial<Golpe>,
): number {
    return new CalculadorDano({ partes: [{ dano, tipo }], ...golpe }, protecao).total;
}

describe("resistências — livro, Resistências", () => {
    it("segue o exemplo do livro: 10 Físico dá 3, e 7 sem tipo dá 2", () => {
        expect(calcularTotal(10, FISICO, EXEMPLO)).toBe(3);
        expect(calcularTotal(7, undefined, EXEMPLO)).toBe(2);
    });

    it("segue o exemplo de dois tipos, com a conta aberta: 3 do Físico e 5 do Balístico", () => {
        const partes = [{ dano: 10, tipo: FISICO }, { dano: 10, tipo: BALISTICO }];
        const dano = new CalculadorDano({ partes }, EXEMPLO);

        expect(dano.total).toBe(8);
        expect(dano.partes).toEqual([{ dano: 3, tipo: FISICO }, { dano: 5, tipo: BALISTICO }]);
        expect(dano.parcelas).toEqual([
            { origem: "Dano Físico", valor: 10 },
            { origem: "Dano Balístico", valor: 10 },
            { origem: "Resistência a Físico", valor: -2 },
            { origem: "Resistência a dano", valor: -5, detalhe: "em Físico" },
            { origem: "Resistência a dano", valor: -5, detalhe: "em Balístico" },
        ]);
    });

    it("não muda o golpe que recebeu", () => {
        const partes = [{ dano: 10, tipo: FISICO }];

        expect(new CalculadorDano({ partes }, EXEMPLO).total).toBe(3);
        expect(partes).toEqual([{ dano: 10, tipo: FISICO }]);
    });

    it("contra Mental, só a resistência Mental reduz", () => {
        const protecao = { resistenciaDano: 5, resistencias: { [MENTAL]: 1 } };

        expect(calcularTotal(10, MENTAL, protecao)).toBe(9);
    });

    it("o que ignora resistência nunca mexe na resistência a dano", () => {
        expect(calcularTotal(20, FISICO, EXEMPLO, { resistenciaIgnorada: 10 })).toBe(15);
    });

    it("uma resistência ao tipo negativa, por ajuste na mão, conta como 0", () => {
        const protecao = { resistenciaDano: 0, resistencias: { [FISICO]: -3 } };

        expect(calcularTotal(10, FISICO, protecao)).toBe(10);
    });

    it("a Fraqueza soma ao golpe daquele tipo, e não cria dano do nada", () => {
        const protecao = { ...NENHUMA, fraquezas: { [FISICO]: 5 } };

        expect(calcularTotal(10, FISICO, protecao)).toBe(15);
        expect(calcularTotal(0, FISICO, protecao)).toBe(0);
        expect(calcularTotal(10, QUIMICO, protecao)).toBe(10);
    });
});

describe("metades e reduções — livro, Cálculos", () => {
    it("corta pela metade antes das reduções fixas: 40 com 7 dá 13", () => {
        expect(calcularTotal(40, FISICO, NENHUMA, { metades: 1, reducoes: 7 })).toBe(13);
    });

    it("duas fontes de metade cortam duas vezes, cada uma para baixo", () => {
        expect(calcularTotal(23, FISICO, NENHUMA, { metades: 2 })).toBe(5);
    });

    it("a metade de um golpe de dois tipos é a do golpe inteiro", () => {
        const partes = [{ dano: 5, tipo: FISICO }, { dano: 5, tipo: QUIMICO }];
        const dano = new CalculadorDano({ partes, metades: 1 }, NENHUMA);

        expect(dano.partes.map((parte) => parte.dano)).toEqual([2, 3]);
    });

    it("a conta diz de quanto era o desconto que não coube", () => {
        const dano = new CalculadorDano({ partes: [{ dano: 4 }], reducoes: 9 }, NENHUMA);

        expect(dano.total).toBe(0);
        expect(dano.parcelas).toEqual([
            { origem: "Dano", valor: 4 },
            { origem: "Reduções do golpe", valor: -4, detalhe: "de 9" },
        ]);
    });
});
