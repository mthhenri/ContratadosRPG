import { describe, expect, it } from "vitest";

import { GUIA_PONTOS_NPC } from "../_livro/guia";
import type { FormulaDto } from "../comum";
import { calcularPrecoDados } from "../criatura";
import { ArmaNpcEnum, CategoriaNpcEnum, CondicaoEnum } from "../enums";
import { ARMAS_NPC } from "./ataques-npc.dados";
import { CalculadorAtaqueNpc } from "./calculador-ataque-npc";

const { CIVIL, ELITE, LENDARIO, OPERATIVO, VETERANO } = CategoriaNpcEnum;
const { CORPO_A_CORPO, FUZIL, PISTOLA, RIFLE } = ArmaNpcEnum;

function criarMotor(categoria: CategoriaNpcEnum, nivel: number): CalculadorAtaqueNpc {
    return new CalculadorAtaqueNpc({ categoria, nivel });
}

/** "1D8 + 2D6 + 35", na ordem da tabela do Guia. */
function escrever(formula: FormulaDto | null | undefined): string {
    if (!formula) return "";

    const dados = formula.dados.map(({ faces, quantidade }) => `${quantidade}D${faces}`);

    return [...dados, ...(formula.fixo ? [formula.fixo] : [])].join(" + ");
}

describe("Pontos de Dano — Guia, Ataques e Equipamentos de NPC", () => {
    it("segue a tabela nos 21 Níveis, e o Civil tem metade", () => {
        const calcular = (categoria: CategoriaNpcEnum): readonly number[] =>
            GUIA_PONTOS_NPC.map((_, nivel) => criarMotor(categoria, nivel).calcularPontos());

        expect(GUIA_PONTOS_NPC).toHaveLength(21);
        expect(calcular(OPERATIVO)).toEqual(GUIA_PONTOS_NPC);
        expect(calcular(CIVIL).slice(0, 4)).toEqual([7, 7, 10, 17]);
    });

    it("com pressa, os pontos são o dano, e o crítico soma 10", () => {
        expect(criarMotor(VETERANO, 7).calcularDanoFixo()).toEqual({ normal: 45, critico: 55 });
    });
});

describe("A Arma, por Categoria — Guia", () => {
    it("segue a tabela, com o preço dos dados entre parênteses", () => {
        const linhas = Object.values(CategoriaNpcEnum).map((categoria) =>
            [PISTOLA, FUZIL, RIFLE, CORPO_A_CORPO].map((arma) => {
                const formula = ARMAS_NPC[categoria][arma];

                return formula ? `${escrever(formula)} (${calcularPrecoDados(formula.dados)})` : "";
            }));

        // No corpo a corpo, o Guia ainda escreve "+ atributo", que é de quem segura a arma.
        expect(linhas).toEqual([
            ["1D6 (3)", "", "", "2D6 (6)"],
            ["2D6 + 3 (6)", "2D8 + 4 (8)", "2D10 + 5 (10)", "3D6 + 6 (9)"],
            [
                "1D8 + 2D6 + 6 (10)", "1D10 + 2D8 + 8 (13)", "1D12 + 2D10 + 10 (16)",
                "2D8 + 2D6 + 12 (14)",
            ],
            [
                "1D8 + 2D6 + 12 (10)", "1D10 + 2D8 + 16 (13)", "1D12 + 2D10 + 20 (16)",
                "2D8 + 2D6 + 12 (14)",
            ],
            [
                "1D10 + 3D6 + 18 (14)", "1D12 + 3D8 + 24 (18)", "1D12 + 3D10 + 30 (21)",
                "2D10 + 3D6 + 18 (19)",
            ],
        ]);
    });

    // Os ataques das cinco fichas prontas do Guia.
    it.each([
        [CIVIL, 1, CORPO_A_CORPO, "2D6 + 1"],
        [OPERATIVO, 4, FUZIL, "2D8 + 32"],
        [VETERANO, 7, PISTOLA, "1D8 + 2D6 + 35"],
        [ELITE, 12, RIFLE, "1D12 + 2D10 + 44"],
        [LENDARIO, 16, PISTOLA, "1D10 + 3D6 + 56"],
    ])("fecha a ficha pronta: %s de Nível %i com %s causa %s", (categoria, nivel, arma, dano) => {
        expect(escrever(criarMotor(categoria, nivel).montarFormula(arma))).toBe(dano);
    });

    it("se a arma passar dos pontos do Nível, vale a linha de cima da tabela", () => {
        const obter = (categoria: CategoriaNpcEnum, nivel: number, arma: ArmaNpcEnum): string =>
            escrever(criarMotor(categoria, nivel).obterArma(arma));

        // Rifle do Elite: 16 + 20 = 36, e o Nível 3 dá 35. O do Veterano, 26, cabe.
        expect(obter(ELITE, 3, RIFLE)).toBe("1D12 + 2D10 + 10");
        expect(obter(ELITE, 4, RIFLE)).toBe("1D12 + 2D10 + 20");

        // No Nível 0, com 15 pontos, desce até o Operativo.
        expect(obter(LENDARIO, 0, RIFLE)).toBe("2D10 + 5");
        expect(obter(OPERATIVO, 0, RIFLE)).toBe("2D10 + 5");
        expect(obter(OPERATIVO, 0, CORPO_A_CORPO)).toBe("3D6 + 6");
    });

    it("em nenhum Nível o dano fixo fica negativo", () => {
        for (const categoria of Object.values(CategoriaNpcEnum)) {
            GUIA_PONTOS_NPC.forEach((_, nivel) => {
                for (const arma of Object.values(ArmaNpcEnum)) {
                    const formula = criarMotor(categoria, nivel).montarFormula(arma);

                    expect(formula?.fixo ?? 0).toBeGreaterThanOrEqual(0);
                }
            });
        }
    });

    it("o Civil não usa fuzil nem rifle", () => {
        expect(criarMotor(CIVIL, 4).montarFormula(FUZIL)).toBeNull();
        expect(criarMotor(CIVIL, 4).obterArma(RIFLE)).toBeNull();
    });

    it("a condição desconta o preço dela, e o dobro em área", () => {
        const condicao = { condicao: CondicaoEnum.HESITANTE };
        const montar = (emArea: boolean): string =>
            escrever(criarMotor(VETERANO, 7).montarFormula(PISTOLA, { condicao, emArea }));

        expect(montar(false)).toBe("1D8 + 2D6 + 30");
        expect(montar(true)).toBe("1D8 + 2D6 + 25");
    });
});
