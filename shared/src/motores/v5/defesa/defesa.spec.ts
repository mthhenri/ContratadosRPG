import { describe, expect, it } from "vitest";

import { BaseAgente, somarParcelas, type ModificadoresDto as Modificadores } from "../comum";
import { NumeroAgenteEnum, TipoDanoEnum } from "../enums";
import { criarAtributos } from "../_livro/atributos";
import { CalculadorDefesa } from "./calculador-defesa";
import { calcularDanoRecebido } from "./defesa";

const { FISICO, QUIMICO, MENTAL, BALISTICO } = TipoDanoEnum;
const atributos = criarAtributos({ DESTREZA: 3, VIGOR: 4, VONTADE: -1 });

describe("Defesa e reações — livro, Defesa e Iniciativa e Reações", () => {
    const criar = (modificadores: Modificadores = {}, nivel = 7): CalculadorDefesa =>
        new CalculadorDefesa(new BaseAgente(nivel, atributos, modificadores));
    const reagir = (modificadores?: Modificadores): number[] => {
        const defesa = criar(modificadores);
        return [defesa.calcularEsquivar(), defesa.calcularBloquear(), defesa.calcularResistir()]
            .map(({ total }) => total);
    };

    it("Defesa é 10 + Nível, e cada reação soma o seu atributo", () => {
        expect([0, 7, 20].map((nivel) => criar({}, nivel).calcularDefesa().total))
            .toEqual([10, 17, 30]);
        expect(reagir()).toEqual([20, 21, 16]);
    });

    it.each(["Escudo", "Fragmento", "Habilidade", "Condição"])(
        "bônus de Defesa de %s sobe as três reações", (origem) => {
            const bonus = [{ numero: NumeroAgenteEnum.DEFESA, origem, valor: 2 }];
            expect(criar({ bonus }).calcularDefesa().total).toBe(19);
            expect(reagir({ bonus })).toEqual([22, 23, 18]);
        });

    it("bônus de uma reação só não mexe na Defesa nem nas outras", () => {
        const bonus = [{ numero: NumeroAgenteEnum.BLOQUEAR, origem: "Escudo", valor: 3 }];
        expect(criar({ bonus }).calcularDefesa().total).toBe(17);
        expect(reagir({ bonus })).toEqual([20, 24, 16]);
    });

    it("o ajuste na Defesa também chega às reações, e o total não depende da ordem", () => {
        const bonus = [1, 2, 3].map((valor) =>
            ({ numero: NumeroAgenteEnum.DEFESA, origem: `Fonte ${valor}`, valor }));
        const ajustes = [{ numero: NumeroAgenteEnum.DEFESA, diferenca: 5 }];
        expect(reagir({ bonus, ajustes }))
            .toEqual(reagir({ bonus: [...bonus].reverse(), ajustes }));
        const conta = criar({ bonus, ajustes }).calcularEsquivar();
        expect(conta.total).toBe(31);
        expect(somarParcelas(conta.parcelas)).toBe(31);
    });
});

describe("CalculadorDefesa, resistências — livro, Resistências", () => {
    it("soma as fontes e separa resistência a dano da resistência ao tipo", () => {
        const bonus = [
            { numero: NumeroAgenteEnum.RESISTENCIA_DANO, origem: "Casca Grossa", valor: 4 },
            { numero: NumeroAgenteEnum.RESISTENCIA_DANO, origem: "Estimulante", valor: 2 },
            {
                numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano: FISICO,
                origem: "Colete", valor: 3,
            },
        ];
        const { dano, tipos } = new CalculadorDefesa(new BaseAgente(0, atributos, { bonus }))
            .calcularResistencias();
        expect(dano.total).toBe(6);
        expect(tipos[FISICO].total).toBe(3);
        expect(tipos[MENTAL].total).toBe(0);
    });
});

describe("calcularDanoRecebido — livro, Resistências", () => {
    const golpe = (dano: number, tipo?: TipoDanoEnum) => ({ dano, ...(tipo && { tipo }) });

    it("dá 3 no exemplo do livro: resistência a dano 5, Física 2, golpe Físico de 10", () => {
        const dto = { resistenciaDano: 5, resistencias: { [FISICO]: 2 } };
        expect(calcularDanoRecebido({ ...dto, partes: [golpe(10, FISICO)] }).total).toBe(3);
        expect(calcularDanoRecebido({ ...dto, partes: [golpe(7)] }).total).toBe(2);
        expect(calcularDanoRecebido({ ...dto, partes: [golpe(4, FISICO)] }).total).toBe(0);
    });

    it("contra Mental, só a resistência Mental reduz", () => {
        expect(calcularDanoRecebido({
            partes: [golpe(10, MENTAL)], resistenciaDano: 5, resistencias: { [MENTAL]: 1 },
        }).total).toBe(9);
    });

    it("ignorar resistência não passa da resistência ao tipo", () => {
        expect(calcularDanoRecebido({
            partes: [golpe(20, BALISTICO)], resistenciaDano: 5,
            resistencias: { [BALISTICO]: 3 }, resistenciaIgnorada: 10,
        }).total).toBe(15);
    });

    it("corta pela metade antes das resistências e das reduções fixas: 40 com 7 dá 13", () => {
        expect(calcularDanoRecebido({
            partes: [golpe(40, FISICO)], resistenciaDano: 0, resistencias: {},
            metades: 1, reducoes: 7,
        }).total).toBe(13);
    });

    it("duas fontes de metade valem as duas, cada uma para baixo: 20 vira 5, e 23 também", () => {
        const cortar = (dano: number) => calcularDanoRecebido({
            partes: [golpe(dano, FISICO)], resistenciaDano: 0, resistencias: {}, metades: 2,
        }).total;
        expect([cortar(20), cortar(23)]).toEqual([5, 5]);
    });

    it("a metade de um golpe de dois tipos é a do golpe inteiro", () => {
        const { total, partes } = calcularDanoRecebido({
            partes: [golpe(5, FISICO), golpe(5, QUIMICO)], resistenciaDano: 0, resistencias: {},
            metades: 1,
        });
        expect(total).toBe(5);
        expect(partes.map(({ dano }) => dano)).toEqual([2, 3]);
    });

    it("num golpe de dois tipos, a resistência a dano desconta em cada parte", () => {
        const dto = { resistenciaDano: 5, resistencias: {} };
        expect(calcularDanoRecebido({
            ...dto, partes: [golpe(10, FISICO), golpe(10, QUIMICO)],
        }).total).toBe(10);
        const { partes } = calcularDanoRecebido({
            partes: [golpe(10, FISICO), golpe(10, QUIMICO)],
            resistenciaDano: 5, resistencias: { [FISICO]: 2 },
        });
        expect(partes.map(({ dano }) => dano)).toEqual([3, 5]);
    });

    it("duas partes do mesmo tipo contam como uma", () => {
        expect(calcularDanoRecebido({
            partes: [golpe(10, BALISTICO), golpe(6, BALISTICO)],
            resistenciaDano: 5, resistencias: { [BALISTICO]: 2 },
        }).total).toBe(9);
    });

    it("a Fraqueza soma no golpe daquele tipo, e não cria dano do nada", () => {
        const dto = { resistenciaDano: 0, resistencias: {}, fraquezas: { [FISICO]: 5 } };
        expect(calcularDanoRecebido({ ...dto, partes: [golpe(10, FISICO)] }).total).toBe(15);
        expect(calcularDanoRecebido({ ...dto, partes: [golpe(0, FISICO)] }).total).toBe(0);
    });

    it("abre a conta do exemplo do livro: 10 Físico e 10 Balístico, com 5 e 2, dá 8", () => {
        const { parcelas, total } = calcularDanoRecebido({
            partes: [golpe(10, FISICO), golpe(10, BALISTICO)],
            resistenciaDano: 5, resistencias: { [FISICO]: 2 },
        });
        expect(total).toBe(8);
        expect(parcelas).toEqual([
            { origem: "Dano Físico", valor: 10 },
            { origem: "Dano Balístico", valor: 10 },
            { origem: "Resistência a Físico", valor: -2 },
            { origem: "Resistência a dano", valor: -5, detalhe: "em Físico" },
            { origem: "Resistência a dano", valor: -5, detalhe: "em Balístico" },
        ]);
    });

    it("a conta segue a ordem do livro e diz o que não chegou a valer", () => {
        const { parcelas, total } = calcularDanoRecebido({
            partes: [golpe(21, FISICO)], resistenciaDano: 4, resistencias: { [FISICO]: 6 },
            fraquezas: { [FISICO]: 3 }, resistenciaIgnorada: 2, metades: 1, reducoes: 9,
        });
        expect(total).toBe(0);
        expect(parcelas).toEqual([
            { origem: "Dano Físico", valor: 21 },
            { origem: "Metade do dano", valor: -11, detalhe: "21 ÷ 2" },
            { origem: "Fraqueza a Físico", valor: 3 },
            {
                origem: "Resistência a Físico", valor: -4,
                detalhe: "6 − 2 que o golpe ignora",
            },
            { origem: "Resistência a dano", valor: -4 },
            { origem: "Reduções do golpe", valor: -5, detalhe: "de 9" },
        ]);
    });

    it("as linhas da conta somam sempre o que passou", () => {
        for (const dano of [0, 1, 4, 9, 23, 80]) {
            for (const metades of [0, 1, 2]) {
                const { parcelas, total } = calcularDanoRecebido({
                    partes: [golpe(dano, FISICO), golpe(7, MENTAL), golpe(dano)],
                    resistenciaDano: 5, resistencias: { [FISICO]: 6, [MENTAL]: 2 },
                    fraquezas: { [FISICO]: 1 }, resistenciaIgnorada: 3, metades, reducoes: 4,
                });
                expect(parcelas.reduce((soma, { valor }) => soma + valor, 0)).toBe(total);
            }
        }
    });
});
