import { describe, expect, it } from "vitest";

import { GUIA_VIDAS_CIVIL, GUIA_VIDAS_NPC } from "../_livro/guia";
import { CalculadorDano } from "../defesa/calculador-dano";
import { CategoriaNpcEnum, TipoAcaoEnum, TipoDanoEnum } from "../enums";
import { CalculadorNpc } from "./calculador-npc";
import { CATEGORIAS_NPC, LUTAS_PARELHAS } from "./npc.dados";

const { CIVIL, ELITE, LENDARIO, OPERATIVO, VETERANO } = CategoriaNpcEnum;
const CATEGORIAS = Object.values(CategoriaNpcEnum);

function criarMotor(categoria: CategoriaNpcEnum, nivel = 7): CalculadorNpc {
    return new CalculadorNpc({ categoria, nivel });
}

/** "3D20+9", como no Guia. */
function escreverTeste(motor: CalculadorNpc, ehBom: boolean): string {
    const { dados, valorFixo } = motor.montarTeste(ehBom);

    return `${dados}D20+${valorFixo}`;
}

describe("CalculadorNpc — Guia, Categoria e Nível", () => {
    it("segue as tabelas de Vida nos 21 Níveis", () => {
        const calcular = (categoria: CategoriaNpcEnum): readonly number[] =>
            GUIA_VIDAS_NPC.map((_, nivel) => criarMotor(categoria, nivel).calcularVida());

        expect(GUIA_VIDAS_NPC).toHaveLength(21);
        expect(calcular(CIVIL)).toEqual(GUIA_VIDAS_CIVIL);

        for (const categoria of [OPERATIVO, VETERANO, ELITE, LENDARIO]) {
            expect(calcular(categoria)).toEqual(GUIA_VIDAS_NPC);
        }
    });

    it("segue Os Números de cada Categoria, no Nível 7", () => {
        const linhas = CATEGORIAS.map((categoria) => {
            const motor = criarMotor(categoria);

            return [
                motor.categoria.bonsEm, escreverTeste(motor, true), escreverTeste(motor, false),
                motor.calcularDefesa(), motor.calcularDt(), motor.categoria.atributo,
            ];
        });

        expect(linhas).toEqual([
            [1, "2D20+7", "1D20+7", 17, 19, 1],
            [2, "2D20+8", "1D20+7", 19, 21, 2],
            [3, "3D20+9", "2D20+7", 20, 23, 3],
            [4, "3D20+10", "2D20+7", 21, 25, 4],
            [5, "4D20+11", "2D20+7", 22, 27, 5],
        ]);
    });

    // As cinco fichas prontas do Guia.
    it.each([
        [CIVIL, 1, [27, 11, 13, "1D6", "2D20+1", "1D20+1", 0, 3, 13]],
        [OPERATIVO, 4, [70, 16, 18, "2D6", "2D20+5", "1D20+4", 3, 6, 35]],
        [VETERANO, 7, [85, 20, 23, "3D6", "3D20+9", "2D20+7", 6, 9, 42]],
        [ELITE, 12, [110, 26, 30, "4D6", "3D20+15", "2D20+12", 9, 14, 55]],
        [LENDARIO, 16, [130, 31, 36, "5D6", "4D20+20", "2D20+16", 12, 18, 65]],
    ])("fecha a ficha pronta: %s de Nível %i", (categoria, nivel, ficha) => {
        const motor = criarMotor(categoria, nivel);
        const [{ faces, quantidade }] = motor.montarIniciativa().dados;

        expect([
            motor.calcularVida(), motor.calcularDefesa(), motor.calcularDt(),
            `${quantidade}D${faces}`, escreverTeste(motor, true), escreverTeste(motor, false),
            motor.obterProtecao().resistencias.FISICO, motor.calcularEnergiaRodada(),
            motor.calcularSocorro(),
        ]).toEqual(ficha);

        // Ele pode rolar todos os dados de Iniciativa de novo.
        expect(motor.contarRerolagens()).toBe(quantidade);
    });

    it("anda 9 metros, ou 10 quando é bom em correr", () => {
        expect(criarMotor(VETERANO).calcularDeslocamento()).toBe(9);
        expect(criarMotor(VETERANO).calcularDeslocamento(true)).toBe(10);
    });
});

describe("a resistência — Guia, A Resistência, por Categoria", () => {
    it("fica de fora até o Nível 2", () => {
        const medir = (nivel: number): number | undefined =>
            criarMotor(LENDARIO, nivel).obterProtecao().resistencias.BALISTICO;

        expect([0, 2, 3, 20].map(medir)).toEqual([0, 0, 12, 12]);
    });

    it("segue o exemplo: um tiro de 50 tira 44 da Veterana, e o fogo tira os 50", () => {
        const protecao = criarMotor(VETERANO).obterProtecao();
        const sofrer = (tipo: TipoDanoEnum): number =>
            new CalculadorDano({ partes: [{ dano: 50, tipo }] }, protecao).total;

        expect(sofrer(TipoDanoEnum.BALISTICO)).toBe(44);
        expect(sofrer(TipoDanoEnum.QUIMICO)).toBe(50);
    });
});

describe("Oponentes — Guia", () => {
    it("ganha Trunfos, Socorros e Ações Lendárias pela Categoria", () => {
        const { MOVIMENTO, PADRAO } = TipoAcaoEnum;

        expect(CATEGORIAS.map((categoria) => {
            const { acaoSocorro, acoesLendarias, socorros, trunfos } = CATEGORIAS_NPC[categoria];

            return [trunfos, socorros, acaoSocorro, acoesLendarias];
        })).toEqual([
            [0, 0, null, 0], [0, 1, PADRAO, 0], [1, 1, MOVIMENTO, 0], [2, 2, MOVIMENTO, 1],
            [3, 3, MOVIMENTO, 2],
        ]);
    });

    it("a Armadilha causa 10 + Nível: 22 no Nível 12", () => {
        expect(criarMotor(ELITE, 12).calcularArmadilha()).toBe(22);
    });

    it("segue a tabela de Uma Luta Parelha", () => {
        const linhas = Object.values(LUTAS_PARELHAS)
            .map((luta): readonly unknown[] => Object.values(luta));

        expect(linhas).toEqual([[3, 5, 2, 0, null], [4, 7, 3, 1, null], [5, 8, 4, 2, 0]]);
    });
});
