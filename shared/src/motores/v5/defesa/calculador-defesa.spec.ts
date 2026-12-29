import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente, type ModificadoresDto as Modificadores } from "../comum";
import { NumeroAgenteEnum, TipoDanoEnum } from "../enums";
import { CalculadorDefesa } from "./calculador-defesa";

const { DEFESA, BLOQUEAR, RESISTENCIA_DANO, RESISTENCIA_TIPO } = NumeroAgenteEnum;
const { FISICO, MENTAL } = TipoDanoEnum;

/** O motor de um agente com Destreza 3, Vigor 4 e Vontade −1. */
function criarMotor(nivel: number, modificadores?: Modificadores): CalculadorDefesa {
    const atributos = criarAtributos({ DESTREZA: 3, VIGOR: 4, VONTADE: -1 });

    return new CalculadorDefesa(new BaseAgente(nivel, atributos, modificadores));
}

/** Esquivar, Bloquear e Resistir, nesta ordem. */
function listarReacoes(motor: CalculadorDefesa): number[] {
    return [motor.calcularEsquivar(), motor.calcularBloquear(), motor.calcularResistir()]
        .map(({ total }) => total);
}

describe("calcularDefesa — livro, Defesa", () => {
    it.each([[0, 10], [7, 17], [20, 30]])("no Nível %i, dá %i", (nivel, defesa) => {
        expect(criarMotor(nivel).calcularDefesa().total).toBe(defesa);
    });
});

describe("as três reações — livro, Iniciativa e Reações", () => {
    it("cada uma soma o seu atributo à Defesa", () => {
        expect(listarReacoes(criarMotor(7))).toEqual([20, 21, 16]);
    });

    it("o que sobe a Defesa sobe as três", () => {
        const bonus = [{ numero: DEFESA, origem: "Exposto", valor: -2 }];

        expect(listarReacoes(criarMotor(7, { bonus }))).toEqual([18, 19, 14]);
    });

    it("o que sobe uma reação não mexe na Defesa nem nas outras", () => {
        const motor = criarMotor(7, { bonus: [{ numero: BLOQUEAR, origem: "Escudo", valor: 3 }] });

        expect(motor.calcularDefesa().total).toBe(17);
        expect(listarReacoes(motor)).toEqual([20, 24, 16]);
    });

    it("a conta separa o ajuste da Defesa do ajuste da reação", () => {
        const ajustes = [{ numero: DEFESA, diferenca: 5 }, { numero: BLOQUEAR, diferenca: 1 }];

        expect(criarMotor(7, { ajustes }).calcularBloquear()).toEqual({
            total: 27,
            parcelas: [
                { origem: "Base", valor: 10 },
                { origem: "Nível", valor: 7 },
                { origem: "Ajuste na Defesa", valor: 5 },
                { origem: "Vigor", valor: 4 },
                { origem: "Ajuste", valor: 1 },
            ],
        });
    });
});

describe("calcularResistencias — livro, Resistências", () => {
    it("soma as fontes e separa a resistência a dano da de cada tipo", () => {
        const { dano, tipos } = criarMotor(7, {
            bonus: [
                { numero: RESISTENCIA_DANO, origem: "Casca Grossa", valor: 4 },
                { numero: RESISTENCIA_DANO, origem: "Estimulante", valor: 2 },
                { numero: RESISTENCIA_TIPO, tipoDano: FISICO, origem: "Colete", valor: 3 },
            ],
        }).calcularResistencias();

        expect([dano.total, tipos[FISICO].total, tipos[MENTAL].total]).toEqual([6, 3, 0]);
    });

    it("uma penalidade não a deixa abaixo de 0", () => {
        const bonus = [{ numero: RESISTENCIA_DANO, origem: "Penalidade", valor: -4 }];

        expect(criarMotor(7, { bonus }).calcularResistencias().dano.total).toBe(0);
    });
});
