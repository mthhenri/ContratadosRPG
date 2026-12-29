import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente, type ModificadoresDto as Modificadores } from "../comum";
import { ClasseEnum, NumeroAgenteEnum } from "../enums";
import { CalculadorEnergia } from "./calculador-energia";

const { ENERGIA_MAXIMA, LIMITE_GASTO } = NumeroAgenteEnum;

/** O motor de um Combatente com Destreza 6, como no exemplo do livro. */
function criarMotor(nivel: number, modificadores?: Modificadores): CalculadorEnergia {
    const agente = new BaseAgente(nivel, criarAtributos({ DESTREZA: 6 }), modificadores);

    return new CalculadorEnergia(agente, ClasseEnum.COMBATENTE);
}

describe("calcularMaxima — livro, Energia e Limites de Energia", () => {
    it("segue o exemplo do livro, com a conta aberta: Nível 7 com Destreza 6 dá 50", () => {
        expect(criarMotor(7).calcularMaxima()).toEqual({
            total: 50,
            parcelas: [
                { origem: "Base da classe", valor: 10 },
                { origem: "Destreza", valor: 12, detalhe: "6 × 2" },
                { origem: "Progressão da classe", valor: 14, detalhe: "7 Níveis × 2" },
                { origem: "Destreza por Nível", valor: 14, detalhe: "7 Níveis × 2" },
            ],
        });
    });

    it("os Fragmentos param no piso, de Nível ÷ 2 + 1", () => {
        const motor = criarMotor(7);

        expect(motor.calcularPiso()).toBe(4);
        expect(motor.calcularMaxima(12).total).toBe(38);
        expect(motor.calcularMaxima(90).total).toBe(4);
        expect(motor.calcularSemFragmentos()).toBe(50);
    });

    it("o ajuste na mão pode passar do piso", () => {
        const ajustes = [{ numero: ENERGIA_MAXIMA, diferenca: -2 }];

        expect(criarMotor(7, { ajustes }).calcularMaxima(90).total).toBe(2);
    });
});

describe("calcularLimiteGasto — livro, Limite de Gasto", () => {
    it.each([[0, 2], [7, 9], [20, 22]])("no Nível %i, dá %i", (nivel, limite) => {
        expect(criarMotor(nivel).calcularLimiteGasto().total).toBe(limite);
    });

    it("o corte do Medo vem depois do bônus e para em 2", () => {
        const bonus = [{ numero: LIMITE_GASTO, origem: "Bônus", valor: 2 }];

        expect(criarMotor(7, { bonus }).calcularLimiteGasto({ corteSanidade: 6 }).total).toBe(5);
        expect(criarMotor(1).calcularLimiteGasto({ corteSanidade: 6 }).total).toBe(2);
    });

    it("o Ofegante tira 1 cada e para em 1, mesmo depois do Medo", () => {
        expect(criarMotor(7).calcularLimiteGasto({ ofegantes: 2 }).total).toBe(7);
        expect(criarMotor(1).calcularLimiteGasto({ corteSanidade: 6, ofegantes: 3 })).toEqual({
            total: 1,
            parcelas: [
                { origem: "Base", valor: 2 },
                { origem: "Nível", valor: 1 },
                { origem: "Medo ou Trauma", valor: -1 },
                { origem: "Ofegante", valor: -1 },
            ],
        });
    });
});

describe("Energia negativa — livro, Energia Negativa", () => {
    it("segue o exemplo do livro: no Nível 0, uma faixa a cada 2", () => {
        const motor = criarMotor(0);
        const contar = (energia: number): number => motor.contarFaixasNegativas(energia);

        expect(motor.calcularFaixaNegativa()).toBe(2);
        expect([5, 0, -1, -2, -3, -4].map(contar)).toEqual([0, 0, 0, 1, 1, 2]);
    });

    it("um bônus no limite de gasto não muda a faixa", () => {
        const bonus = [{ numero: LIMITE_GASTO, origem: "Bônus", valor: 5 }];

        expect(criarMotor(7, { bonus }).calcularFaixaNegativa()).toBe(9);
    });
});
