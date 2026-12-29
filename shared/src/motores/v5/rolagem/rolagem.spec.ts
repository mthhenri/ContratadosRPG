import { describe, expect, it } from "vitest";

import { CriterioRolagemEnum } from "../enums";
import { RoladorDados } from "./rolador-dados";
import {
    rerolarDadoFormula, rerolarDadoTeste, rolarFormula, rolarTeste, usarDadoGuardado,
    usarSegundaChance,
} from "./rolagem";

/** Dados que saem nesta ordem. */
function sair(...valores: readonly number[]) {
    const fila = [...valores];
    return (): number => {
        const valor = fila.shift();
        if (valor === undefined) throw new Error("Rolou dados demais.");
        return valor;
    };
}

describe("rolagem de testes — livro, Testes e Crítico", () => {
    it("fica com o maior e soma o valor fixo", () => {
        expect(rolarTeste({ dados: 3, valorFixo: 4 }, sair(7, 15, 2))).toMatchObject({
            rolados: [7, 15, 2], criterio: CriterioRolagemEnum.MAIOR, dado: 15, critico: false,
            total: 19,
        });
    });

    it.each([[0, 2], [-1, 3], [-2, 4]])("com %i dados rola %i e fica com o pior", (dados, vezes) => {
        const teste = rolarTeste({ dados, valorFixo: 1 }, sair(...[9, 4, 18, 20].slice(0, vezes)));
        expect(teste.rolados).toHaveLength(vezes);
        expect(teste).toMatchObject({ criterio: CriterioRolagemEnum.PIOR, dado: 4, total: 5 });
    });

    it("o crítico soma 2 e respeita a margem", () => {
        expect(rolarTeste({ dados: 1, valorFixo: 5 }, sair(20)))
            .toMatchObject({ critico: true, total: 27 });
        expect(rolarTeste({ dados: 1, valorFixo: 5 }, sair(19)).critico).toBe(false);
        expect(rolarTeste({ dados: 1, valorFixo: 5, margemCritico: 2 }, sair(19)).critico)
            .toBe(true);
    });

    it("Segunda Chance acrescenta um dado, e Mimado troca um", () => {
        const teste = rolarTeste({ dados: 2, valorFixo: 0 }, sair(3, 8));
        expect(usarSegundaChance(teste, sair(14))).toMatchObject({ rolados: [3, 8, 14], total: 14 });
        expect(rerolarDadoTeste(teste, 1, sair(5))).toMatchObject({ rolados: [3, 5], total: 5 });
    });

    it("Segunda Chance tira o pior dado quando é ele que vale", () => {
        const zero = rolarTeste({ dados: 0, valorFixo: 1 }, sair(4, 15));
        expect(zero.total).toBe(5);
        expect(usarSegundaChance(zero, sair())).toMatchObject({ rolados: [15], total: 16 });
        const negativo = rolarTeste({ dados: -1, valorFixo: 0 }, sair(9, 2, 2));
        expect(usarSegundaChance(negativo, sair())).toMatchObject({ rolados: [9, 2], total: 2 });
    });

    it("o dado guardado vale no lugar da rolagem, mesmo com penalidade", () => {
        expect(usarDadoGuardado({ dados: -1, valorFixo: 3 }, 20))
            .toMatchObject({ rolados: [20], critico: true, total: 25, dados: -1 });
    });
});

describe("rolagem de dano e cura", () => {
    const formula = { dados: [{ quantidade: 2, faces: 8 }, { quantidade: 1, faces: 6 }], fixo: 5 };

    it("soma os dados e o fixo", () => {
        const rolada = rolarFormula({ formula }, sair(3, 8, 1));
        expect(rolada).toEqual({
            dados: [{ faces: 8, valor: 3 }, { faces: 8, valor: 8 }, { faces: 6, valor: 1 }],
            fixo: 5, total: 17,
        });
        const outra = rerolarDadoFormula(rolada, 2, sair(6));
        expect(outra.total).toBe(22);
        expect(outra.dados[2]).toEqual({ faces: 6, valor: 6, rerolado: true });
    });

    it("no crítico põe os dados no máximo, sem rolar", () => {
        expect(rolarFormula({ formula, maximizar: true }, sair()))
            .toMatchObject({ total: 27, maximizada: true });
    });

    it("junta duas rolagens e não fica abaixo de 0", () => {
        const [arma, furtivo] = [
            rolarFormula({ formula }, sair(1, 1, 1)),
            rolarFormula({ formula: { dados: [{ quantidade: 1, faces: 6 }], fixo: 0 } }, sair(4)),
        ];
        expect(new RoladorDados().juntarRoladas(arma, furtivo).total).toBe(12);
        expect(rolarFormula({ formula: { dados: [], fixo: -2 } }).total).toBe(0);
    });
});
