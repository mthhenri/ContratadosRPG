import { describe, expect, it } from "vitest";

import { GUIA_RESISTENCIAS } from "../_livro/guia";
import { SubtipoDanoEnum, TipoDanoEnum } from "../enums";
import { CalculadorDanoCriatura, type GolpeContraCriatura } from "./calculador-dano-criatura";
import {
    calcularFraqueza, calcularLimiteResistencia, CalculadorResistencias,
} from "./calculador-resistencias";
import type { ProtecaoCriatura } from "./resistencias.dados";

const { BALISTICO, EXPLOSAO, FISICO, MENTAL, QUIMICO } = TipoDanoEnum;
const { ACIDO, CORTE, FOGO, IMPACTO } = SubtipoDanoEnum;

const FRAQUEZA_FOGO = { tipo: QUIMICO, subtipo: FOGO, valor: 17 };

// A criatura de Nível 7 do exemplo do Guia.
const EXEMPLO: ProtecaoCriatura = {
    resistencias: [
        { tipo: FISICO, valor: 10 }, { tipo: BALISTICO, valor: 10 }, { tipo: EXPLOSAO, valor: 10 },
    ],
    fraquezas: [FRAQUEZA_FOGO],
};

function criarMotor(protecao: Partial<ProtecaoCriatura> = {}, nivel = 7): CalculadorResistencias {
    return new CalculadorResistencias(nivel, { ...EXEMPLO, ...protecao });
}

/** O que passa de um golpe numa criatura de Nível 7. */
function calcularTotal(
    golpe: GolpeContraCriatura, protecao: Partial<ProtecaoCriatura> = {},
): number {
    return new CalculadorDanoCriatura(golpe, { ...EXEMPLO, ...protecao }, 7).total;
}

describe("CalculadorResistencias — Guia, Resistências e Fraquezas", () => {
    it("segue a tabela de pontos, limite e Fraqueza nos 21 Níveis", () => {
        const calculada = GUIA_RESISTENCIAS.map((_, nivel) => [
            criarMotor({}, nivel).calcularPontos(), calcularLimiteResistencia(nivel),
            calcularFraqueza(nivel),
        ]);

        expect(calculada).toHaveLength(21);
        expect(calculada).toEqual(GUIA_RESISTENCIAS);
    });

    it("o exemplo gasta 30 dos 31 pontos e fecha", () => {
        expect(criarMotor().calcularCusto()).toBe(30);
        expect(criarMotor().listarProblemas()).toEqual([]);
    });

    it("com Ácido 8 de segunda Fraqueza, há 39 pontos", () => {
        const fraquezas = [FRAQUEZA_FOGO, { tipo: QUIMICO, subtipo: ACIDO, valor: 8 }];

        expect(criarMotor({ fraquezas }).calcularPontos()).toBe(39);
        expect(criarMotor({ fraquezas }).listarProblemas()).toEqual([]);
    });

    it("cobra metade pelo subtipo, 3 pela resistência a dano e 10 + Nível pela imunidade", () => {
        const custar = (protecao: Partial<ProtecaoCriatura>): number =>
            criarMotor({ resistencias: [], ...protecao }).calcularCusto();

        expect(custar({ resistencias: [{ tipo: FISICO, subtipo: CORTE, valor: 10 }] })).toBe(5);
        expect(custar({ resistencias: [{ tipo: FISICO, subtipo: CORTE, valor: 7 }] })).toBe(3);
        expect(custar({ resistenciaDano: 4 })).toBe(12);
        expect(custar({ imunidades: [{ tipo: FISICO, subtipo: IMPACTO }] })).toBe(17);
        expect(custar({ imunidades: [{ tipo: FISICO }] })).toBe(34);
    });

    it("avisa quando as resistências passam dos pontos", () => {
        expect(criarMotor({ resistenciaDano: 1 }).listarProblemas())
            .toEqual(["As resistências custam 33 pontos, e há 31."]);
    });

    it("cobra a primeira Fraqueza inteira e limita as outras", () => {
        const conferir = (...valores: readonly number[]): readonly string[] => criarMotor({
            fraquezas: valores.map((valor) => ({ tipo: QUIMICO, subtipo: FOGO, valor })),
        }).listarProblemas();

        expect(conferir()).toEqual(["Falta a Fraqueza obrigatória."]);
        expect(conferir(16)).toEqual(["A primeira Fraqueza precisa valer 17 ou mais."]);
        expect(conferir(20)).toEqual([]);
        expect(conferir(17, 5, 17)).toEqual([]);
        expect(conferir(17, 4)).toEqual(["A Fraqueza a Químico[Fogo] vai de 5 a 17."]);
        expect(conferir(17, 18)).toEqual(["A Fraqueza a Químico[Fogo] vai de 5 a 17."]);
    });

    it("não deixa o mesmo alvo ter resistência e Fraqueza, mas aceita o tipo e um subtipo", () => {
        const comFraqueza = (subtipo?: SubtipoDanoEnum): readonly string[] =>
            criarMotor({ fraquezas: [{ tipo: FISICO, subtipo, valor: 17 }] }).listarProblemas();

        expect(comFraqueza()).toEqual(["Há resistência e Fraqueza a Físico."]);
        expect(comFraqueza(CORTE)).toEqual([]);
    });

    it("não deixa a imunidade a um tipo andar com a Fraqueza a um subtipo dele", () => {
        const conferir = (subtipo?: SubtipoDanoEnum): readonly string[] =>
            criarMotor({ resistencias: [], imunidades: [{ tipo: QUIMICO, subtipo }] })
                .listarProblemas();

        const aviso = "Há imunidade a Químico e Fraqueza a Químico[Fogo].";

        expect(conferir()).toContain(aviso);
        expect(conferir(ACIDO)).toEqual([]);
    });

    it("só aceita uma imunidade a um tipo, e nada contra o dano Mental", () => {
        const imunidades = [{ tipo: FISICO }, { tipo: BALISTICO }];
        const problemas = criarMotor({ resistencias: [], imunidades }, 20).listarProblemas();

        // No Nível 20, a primeira Fraqueza do exemplo também é pequena.
        expect(problemas).toContain("Só pode haver imunidade a um tipo.");
        expect(criarMotor({ resistencias: [{ tipo: MENTAL, valor: 1 }] }).listarProblemas())
            .toEqual(["Criaturas não sofrem dano Mental."]);
    });
});

describe("CalculadorDanoCriatura — Guia, Resistências e Fraquezas", () => {
    const fogo = { dano: 20, tipo: QUIMICO, subtipo: FOGO };

    it("segue o exemplo: um tiro de 40 tira 30, e um golpe de fogo de 20 tira 37", () => {
        expect(calcularTotal({ partes: [{ dano: 40, tipo: BALISTICO }] })).toBe(30);
        expect(calcularTotal({ partes: [fogo] })).toBe(37);
    });

    it("dobra a Fraqueza no crítico", () => {
        expect(calcularTotal({ partes: [fogo], critico: true })).toBe(20 + 34);
    });

    it("a Fraqueza a um subtipo não vale para os outros nem para o tipo sozinho", () => {
        expect(calcularTotal({ partes: [{ dano: 20, tipo: QUIMICO, subtipo: ACIDO }] })).toBe(20);
        expect(calcularTotal({ partes: [{ dano: 20, tipo: QUIMICO }] })).toBe(20);
    });

    it("cada Fraqueza soma uma vez por golpe, mesmo com duas partes do tipo", () => {
        const fraquezas = [{ tipo: QUIMICO, valor: 17 }];
        const partes = [fogo, { dano: 5, tipo: QUIMICO, subtipo: ACIDO }];

        expect(calcularTotal({ partes }, { fraquezas })).toBe(25 + 17);
    });

    it("a soma das resistências para no limite do golpe", () => {
        const resistencias = [
            { tipo: FISICO, valor: 8 }, { tipo: FISICO, subtipo: CORTE, valor: 8 },
        ];
        const corte = [{ dano: 40, tipo: FISICO, subtipo: CORTE }];

        expect(calcularTotal({ partes: corte }, { resistencias, resistenciaDano: 5 })).toBe(30);
        expect(calcularTotal({ partes: [{ dano: 40, tipo: FISICO }] }, { resistencias })).toBe(32);
    });

    it("num golpe de dois tipos, cada um tem o seu limite", () => {
        const partes = [{ dano: 33, tipo: FISICO }, { dano: 34, tipo: EXPLOSAO }];

        // 67 − 10 − 10. Com a resistência a dano, cada tipo já está no limite.
        expect(calcularTotal({ partes })).toBe(47);
        expect(calcularTotal({ partes }, { resistenciaDano: 5 })).toBe(47);

        // O que sobra do limite de um tipo não muda o do outro: 67 − 4 − 10.
        const resistencias = [{ tipo: FISICO, valor: 4 }, { tipo: EXPLOSAO, valor: 10 }];

        expect(calcularTotal({ partes }, { resistencias })).toBe(53);
    });

    it("dois subtipos do mesmo tipo dividem um limite só", () => {
        const resistencias = [
            { tipo: FISICO, subtipo: CORTE, valor: 8 },
            { tipo: FISICO, subtipo: IMPACTO, valor: 8 },
        ];
        const partes = [
            { dano: 20, tipo: FISICO, subtipo: CORTE },
            { dano: 20, tipo: FISICO, subtipo: IMPACTO },
        ];

        expect(calcularTotal({ partes }, { resistencias })).toBe(30);
    });

    it("o que ignora resistência age antes do limite e poupa a resistência a dano", () => {
        const corte = { partes: [{ dano: 40, tipo: FISICO }], resistenciaIgnorada: 6 };

        expect(calcularTotal(corte)).toBe(36);
        expect(calcularTotal(corte, { resistenciaDano: 3 })).toBe(33);
        expect(calcularTotal({ ...corte, resistenciaIgnorada: 99 }, { resistenciaDano: 3 }))
            .toBe(37);
    });

    it("o que ignora resistência se gasta: vale uma vez entre o tipo e o subtipo", () => {
        const resistencias = [
            { tipo: FISICO, valor: 5 }, { tipo: FISICO, subtipo: CORTE, valor: 5 },
        ];
        const partes = [{ dano: 40, tipo: FISICO, subtipo: CORTE }];

        expect(calcularTotal({ partes, resistenciaIgnorada: 6 }, { resistencias })).toBe(36);
    });

    it("a Fraqueza não fere quem é imune ao golpe", () => {
        expect(calcularTotal({ partes: [fogo] }, { imunidades: [{ tipo: QUIMICO }] })).toBe(0);
    });

    it("o dano sem tipo só é reduzido pela resistência a dano", () => {
        expect(calcularTotal({ partes: [{ dano: 20 }] })).toBe(20);
        expect(calcularTotal({ partes: [{ dano: 20 }] }, { resistenciaDano: 3 })).toBe(17);
    });

    it("não sofre dano Mental nem o tipo a que é imune", () => {
        expect(calcularTotal({ partes: [{ dano: 40, tipo: MENTAL }] })).toBe(0);

        const imunidades = [{ tipo: QUIMICO, subtipo: ACIDO }];
        const acido = { dano: 20, tipo: QUIMICO, subtipo: ACIDO };

        expect(calcularTotal({ partes: [acido] }, { imunidades })).toBe(0);
        expect(calcularTotal({ partes: [fogo] }, { imunidades })).toBe(37);
    });

    it("mostra a conta aberta, na ordem, sem mudar o golpe recebido", () => {
        const golpe = { partes: [{ dano: 41, tipo: FISICO }, fogo], metades: 1 };
        const dano = new CalculadorDanoCriatura(golpe, { ...EXEMPLO, resistenciaDano: 2 }, 7);

        expect(dano.parcelas).toEqual([
            { origem: "Dano Físico", valor: 41 },
            { origem: "Dano Químico[Fogo]", valor: 20 },
            { origem: "Metade do dano", valor: -31, detalhe: "61 ÷ 2" },
            { origem: "Fraqueza a Químico[Fogo]", valor: 17 },
            { origem: "Resistência a Físico", valor: -10 },
            { origem: "Resistência a dano", valor: -2, detalhe: "em Químico" },
        ]);
        expect(dano.total).toBe(35);
        expect(golpe.partes.map((parte) => parte.dano)).toEqual([41, 20]);
    });

    it("um golpe fraco não fica negativo", () => {
        expect(calcularTotal({ partes: [{ dano: 6, tipo: FISICO }] })).toBe(0);
    });
});
