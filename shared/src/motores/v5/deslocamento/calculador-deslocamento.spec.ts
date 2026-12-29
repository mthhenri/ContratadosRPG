import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente, type ModificadoresDto as Modificadores } from "../comum";
import { NumeroAgenteEnum } from "../enums";
import { CalculadorDeslocamento } from "./calculador-deslocamento";

const { DEFESA, DESLOCAMENTO } = NumeroAgenteEnum;

/** O motor de um agente com esta Destreza. */
function criarMotor(destreza: number, modificadores?: Modificadores): CalculadorDeslocamento {
    const atributos = criarAtributos({ DESTREZA: destreza });

    return new CalculadorDeslocamento(new BaseAgente(0, atributos, modificadores));
}

describe("calcularMetros — livro, Deslocamento", () => {
    it.each([[-1, 8], [0, 8], [1, 9], [4, 9], [5, 10], [6, 10]])(
        "com Destreza %i, anda %i m", (destreza, metros) => {
            expect(criarMotor(destreza).calcularMetros().total).toBe(metros);
        });

    it("soma só os bônus do deslocamento, com a conta aberta", () => {
        const bonus = [
            { numero: DESLOCAMENTO, origem: "Enrijecido", valor: -2 },
            { numero: DEFESA, origem: "Outro número", valor: 9 },
        ];

        expect(criarMotor(4, { bonus }).calcularMetros()).toEqual({
            total: 7,
            parcelas: [{ origem: "Destreza", valor: 9 }, { origem: "Enrijecido", valor: -2 }],
        });
    });
});

describe("calcularMetros — livro, Lento e Entrar em Furtivo", () => {
    it("cada um corta pela metade, para baixo", () => {
        const motor = criarMotor(1);

        expect(motor.calcularMetros({ lento: true }).total).toBe(4);
        expect(motor.calcularMetros({ furtivo: true }).total).toBe(4);
    });

    it("os dois juntos cortam duas vezes, e a conta mostra cada corte", () => {
        expect(criarMotor(1).calcularMetros({ lento: true, furtivo: true })).toEqual({
            total: 2,
            parcelas: [
                { origem: "Destreza", valor: 9 },
                { origem: "Lento", valor: -5 },
                { origem: "Furtivo", valor: -2 },
            ],
        });
    });

    it("corta depois dos bônus", () => {
        const bonus = [{ numero: DESLOCAMENTO, origem: "Enrijecido", valor: -2 }];

        expect(criarMotor(1, { bonus }).calcularMetros({ lento: true }).total).toBe(3);
    });

    it("o ajuste na mão vem depois do corte e não é cortado", () => {
        const ajustes = [{ numero: DESLOCAMENTO, diferenca: 2 }];

        expect(criarMotor(1, { ajustes }).calcularMetros({ lento: true }).total).toBe(6);
    });

    it("uma penalidade grande para em 0", () => {
        const bonus = [{ numero: DESLOCAMENTO, origem: "Penalidade", valor: -20 }];

        expect(criarMotor(1, { bonus }).calcularMetros({ lento: true }).total).toBe(0);
    });
});
