import { describe, expect, it } from "vitest";
import { ATRIBUTOS } from "../atributos/atributos.dados";
import type { Atributos } from "../atributos";
import { AtributoEnum } from "../enums";
import { CalculadorFaixa } from "./calculador-faixa";
import { LeitorExpressao } from "./leitor-expressao";

const ATRIBUTOS_TESTE = {
    ...Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, 2])),
    [AtributoEnum.LUTA]: 6,
    [AtributoEnum.VONTADE]: -1,
} as Atributos;

function calcular(texto: string) {
    return new CalculadorFaixa(ATRIBUTOS_TESTE, 3).calcular(new LeitorExpressao(texto));
}

/** Percorre todas as faces: é a conta contra a qual a faixa é conferida. */
function enumerar(dados: number, faces: number, somar: (valores: number[]) => number) {
    const resultados = Array.from({ length: faces ** dados }, (_, caso) => somar(
        Array.from({ length: dados }, (__, dado) => (Math.floor(caso / faces ** dado) % faces) + 1),
    ));

    return {
        minimo: resultados.reduce((menor, valor) => Math.min(menor, valor)),
        maximo: resultados.reduce((maior, valor) => Math.max(maior, valor)),
        media: resultados.reduce((soma, valor) => soma + valor, 0) / resultados.length,
    };
}

describe("CalculadorFaixa", () => {
    it("soma dados, atributos, Nível e números", () => {
        expect(calcular("2D6 + FOR + NIV - 1")).toEqual({ minimo: 6, maximo: 16, media: 11 });
    });

    it.each([
        ["4D6kh3", 4, 6, 3, "maiores"], ["3D8kl2", 3, 8, 2, "menores"], ["5D4kh1", 5, 4, 1, "maiores"],
    ])("conta os dados que ficam em %s", (texto, dados, faces, quantos, quais) => {
        const esperado = enumerar(dados, faces, (valores) =>
            [...valores].sort((a, b) => (quais === "maiores" ? b - a : a - b))
                .slice(0, quantos).reduce((soma, valor) => soma + valor, 0));
        const faixa = calcular(texto)!;

        expect(faixa.minimo).toBe(esperado.minimo);
        expect(faixa.maximo).toBe(esperado.maximo);
        expect(faixa.media).toBeCloseTo(esperado.media, 8);
    });

    it("conta o teste com o maior d20 e o +2 do crítico", () => {
        // Luta 6 = 4 dados.
        const esperado = enumerar(4, 20, (valores) => {
            const maior = Math.max(...valores);

            return maior + (maior === 20 ? 2 : 0);
        });
        const faixa = calcular("{LUT}d20")!;

        expect(faixa.maximo).toBe(22);
        expect(faixa.media).toBeCloseTo(esperado.media, 8);
    });

    it("com 0 dados ou menos fica com o pior", () => {
        // Vontade −1 = −1 dado: rola 3 e fica com o menor.
        const esperado = enumerar(3, 20, (valores) => {
            const menor = Math.min(...valores);

            return menor + (menor === 20 ? 2 : 0);
        });

        expect(calcular("{VON}d20")!.media).toBeCloseTo(esperado.media, 8);
    });

    it("segue a quantidade que sai de outro dado", () => {
        const faixa = calcular("(1D4)D6")!;

        expect([faixa.minimo, faixa.maximo]).toEqual([1, 24]);
        expect(faixa.media).toBeCloseTo(8.75, 8);
    });

    it("não diz a faixa de um dado que explode nem de uma conta grande demais", () => {
        expect(calcular("1D6!")).toBeUndefined();
        expect(calcular("100D1000")).toBeUndefined();
        expect(calcular("1D6/(1D2-1)")).toBeUndefined();
    });
});
