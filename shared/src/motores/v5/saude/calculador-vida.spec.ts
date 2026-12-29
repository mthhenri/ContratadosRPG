import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente, type ModificadoresDto as Modificadores } from "../comum";
import { ClasseEnum, NumeroAgenteEnum } from "../enums";
import { CalculadorVida } from "./calculador-vida";

/** O motor de um Combatente. */
function criarMotor(nivel: number, vigor: number, modificadores?: Modificadores): CalculadorVida {
    const agente = new BaseAgente(nivel, criarAtributos({ VIGOR: vigor }), modificadores);

    return new CalculadorVida(agente, ClasseEnum.COMBATENTE);
}

describe("calcularMaxima — livro, Vida", () => {
    it("segue o exemplo do livro, com a conta aberta: Nível 7 com Vigor 4 dá 97", () => {
        expect(criarMotor(7, 4).calcularMaxima()).toEqual({
            total: 97,
            parcelas: [
                { origem: "Base da classe", valor: 50 },
                { origem: "Vigor", valor: 12, detalhe: "4 × 3" },
                { origem: "Progressão da classe", valor: 21, detalhe: "7 Níveis × 3" },
                { origem: "Vigor por Nível", valor: 14, detalhe: "7 Níveis × 2" },
            ],
        });
    });

    it.each([[3, 87], [-1, 61], [0, 71]])(
        "divide para baixo antes de multiplicar: Vigor %i dá %i", (vigor, vida) => {
            expect(criarMotor(7, vigor).calcularMaxima().total).toBe(vida);
        });

    it("o bônus por Nível vale em todos os Níveis, e o comum, uma vez", () => {
        const bonus = [
            { numero: NumeroAgenteEnum.VIDA_POR_NIVEL, origem: "Tanque", valor: 1 },
            { numero: NumeroAgenteEnum.VIDA_MAXIMA, origem: "Outro", valor: 5 },
        ];
        const vida = criarMotor(7, 4, { bonus }).calcularMaxima();

        expect(vida.total).toBe(97 + 7 + 5);
        expect(vida.parcelas.slice(-2)).toEqual([
            { origem: "Tanque", valor: 7, detalhe: "7 Níveis × 1" },
            { origem: "Outro", valor: 5 },
        ]);
    });
});
