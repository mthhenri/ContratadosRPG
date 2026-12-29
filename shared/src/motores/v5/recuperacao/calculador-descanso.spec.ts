import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente } from "../comum";
import { DescansoEnum, ItemEnum, LocalDescansoEnum, NumeroAgenteEnum } from "../enums";
import { criarFichaVazia } from "../preparador";
import { AplicadorDescanso } from "./aplicador-descanso";
import {
    CalculadorDescanso, calcularMultiplicadores, calcularPrecoRefeitorio, calcularRecuperacao,
} from "./calculador-descanso";

const { CURTO, LONGO, MEDIO } = DescansoEnum;

function criarMotor(nivel: number, vigor: number, valor = 0): CalculadorDescanso {
    const bonus = [{ numero: NumeroAgenteEnum.UNIDADE_ENERGIA, origem: "Sustento", valor }];

    const agente = new BaseAgente(nivel, criarAtributos({ VIGOR: vigor }), { bonus });

    return new CalculadorDescanso(agente);
}

describe("CalculadorDescanso — livro, Descanso", () => {
    it("Nível 7 com Vigor 3: 9 de Energia e 16 de Vida", () => {
        const { energia, vida } = criarMotor(7, 3).calcularUnidades();

        expect([energia.total, vida.total]).toEqual([9, 16]);
    });

    it("o Vigor negativo não deixa a Vida abaixo de 0", () => {
        expect(criarMotor(1, -2).calcularVida()).toEqual({
            total: 0,
            parcelas: [
                { origem: "Vigor", valor: -6 }, { origem: "Nível", valor: 1 },
                { origem: "Mínimo", valor: 5 },
            ],
        });
    });

    it("o Sustento soma na unidade de Energia", () => {
        expect(criarMotor(7, 3, 4).calcularEnergia().total).toBe(13);
    });
});

describe("calcularMultiplicadores — livro, Descanso e Descanso na Base", () => {
    it("o médio insalubre dá 3× de Energia e nada de Vida", () => {
        expect(calcularMultiplicadores({ tipo: MEDIO, insalubre: true }))
            .toEqual({ energia: 3, vida: 0 });
    });

    it("na Base, o médio dá 6× e 2× no Alojamento, 5× e 3× na Enfermaria", () => {
        const { ALOJAMENTO, ENFERMARIA } = LocalDescansoEnum;

        expect([ALOJAMENTO, ENFERMARIA].map((local) =>
            calcularMultiplicadores({ tipo: MEDIO, local, confortavel: true })))
            .toEqual([{ energia: 6, vida: 2 }, { energia: 5, vida: 3 }]);
    });

    it("o curto só dá Vida com a Refeição Proteica", () => {
        const proteica = { tipo: CURTO, refeicao: ItemEnum.REFEICAO_PROTEICA };

        expect(calcularMultiplicadores({ tipo: CURTO, confortavel: true }).vida).toBe(0);
        expect(calcularMultiplicadores(proteica).vida).toBe(1);
        expect(calcularMultiplicadores({ ...proteica, interrompido: true }).vida).toBe(0);
    });

    it("a Refeição Completa não vale no curto", () => {
        const refeicao = ItemEnum.REFEICAO_COMPLETA;

        expect([CURTO, LONGO].map((tipo) => calcularMultiplicadores({ tipo, refeicao })))
            .toEqual([{ energia: 2, vida: 0 }, { energia: 10, vida: 5 }]);
    });

    it("nada passa do máximo, e o Refeitório cobra a metade", () => {
        expect(calcularRecuperacao({ atual: 20, maxima: 50, unidade: 9, multiplicador: 6 }))
            .toBe(30);
        expect(calcularPrecoRefeitorio(25)).toBe(12);
    });
});

describe("AplicadorDescanso — livro, Descanso e Usos", () => {
    const vazia = criarFichaVazia("Agente");
    const ficha = {
        ...vazia,
        escolhas: { ...vazia.escolhas, nivel: 7, atributos: criarAtributos({ VIGOR: 3 }) },
        estado: { ...vazia.estado, energeticosDia: 2 },
    };

    it("o descanso médio insalubre do livro recupera 27 de Energia e 0 de Vida", () => {
        const motor = new AplicadorDescanso(ficha, { tipo: MEDIO, insalubre: true });

        expect(motor.calcularGanho()).toEqual({ energia: 27, vida: 0 });
        expect(motor.listarMudancas())
            .toEqual([{ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: 27 }]);
    });

    it("só o longo começa outro dia de Energéticos", () => {
        const zerar = { tipo: "DEFINIR", parte: "estado.energeticosDia", valor: 0 };

        expect([MEDIO, LONGO].map((tipo) => new AplicadorDescanso(ficha, { tipo })
            .listarMudancas().filter((mudanca) => mudanca.parte === zerar.parte)))
            .toEqual([[], [zerar]]);
    });
});
