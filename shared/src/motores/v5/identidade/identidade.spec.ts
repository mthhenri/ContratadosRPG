import { describe, expect, it } from "vitest";

import { CicatrizEnum } from "../enums";
import { lerSecao, lerTabelas } from "../_livro/livro";
import {
    calcularEnergiaCicatriz, listarAssuntosOrigem, listarAvisosOrigem, listarBonusCicatriz,
    validarAreaOrigem, validarPersonalidade,
} from "./identidade";

describe("Personalidade — livro, Personalidade e Fortificação de Traços", () => {
    it("é uma palavra, custa até 6 e tem um estágio por Fortificação", () => {
        const validar = (palavra: string, custos: readonly number[], fortificacoes: number) =>
            validarPersonalidade({ palavra, custos, fortificacoes });
        expect(validar("Determinado", [2, 4, 6], 2)).toEqual([]);
        expect(validar("Muito Determinado", [2], 0)).toHaveLength(1);
        expect(validar("Determinado", [2, 7], 1)).toHaveLength(1);
        expect(validar("Determinado", [2], 1)).toHaveLength(1);
    });
});

describe("Origem — livro, Origem", () => {
    it("a Cicatriz devolve a Energia da tabela", () => {
        const [cabecalho, linha] = lerTabelas(lerSecao("Cicatriz"))[0];
        cabecalho.slice(1).forEach((faixa, indice) => {
            for (const nivel of faixa.split("–").map(Number)) {
                expect(`1D${calcularEnergiaCicatriz(nivel).faces}`).toBe(linha[indice + 1]);
            }
        });
    });

    it("a Fobia pesa em tudo, o Hábito em Vontade e o Laço em nada", () => {
        expect(listarBonusCicatriz(CicatrizEnum.FOBIA)).toHaveLength(10);
        expect(listarBonusCicatriz(CicatrizEnum.HABITO)).toHaveLength(1);
        expect(listarBonusCicatriz(CicatrizEnum.LACO)).toEqual([]);
    });

    it("a Área tem três ou quatro assuntos", () => {
        expect([2, 3, 4, 5].map((quantos) =>
            validarAreaOrigem(Array<string>(quantos).fill("resgate")).length)).toEqual([1, 0, 0, 1]);
    });

    it("Amaldiçoado pelo Passado dá mais uma Área, também ao Experimento", () => {
        const origem = { area: ["a", "b", "c"], areaExtra: ["d", "e", "f"], cicatriz: null };
        const listar = (ehExperimento: boolean, amaldicoado: boolean) =>
            listarAssuntosOrigem({ ...origem, ehExperimento, amaldicoado }).join("");
        expect(listar(false, false)).toBe("abc");
        expect(listar(false, true)).toBe("abcdef");
        expect(listar(true, false)).toBe("");
        expect(listar(true, true)).toBe("def");
        expect(listarAvisosOrigem({
            ...origem, areaExtra: [], ehExperimento: true, amaldicoado: true,
        })).toEqual([
            "A Área de Amaldiçoado pelo Passado tem de 3 a 4 assuntos.", "Falta a Cicatriz.",
        ]);
    });
});
