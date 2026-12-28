import { describe, expect, it } from "vitest";

import { AtributoEnum, NumeroAgenteEnum } from "../enums";
import { dividirParaBaixo, normalizarPeso } from "./arredondar";
import { montarConta, somarParcelas } from "./conta";

describe("dividirParaBaixo — livro, Cálculos", () => {
    it.each([[7, 2, 3], [6, 2, 3], [0, 2, 0], [-1, 2, -1], [-1, 3, -1], [-3, 3, -1]])(
        "%i ÷ %i = %i", (valor, divisor, esperado) => {
            expect(dividirParaBaixo(valor, divisor)).toBe(esperado);
        });
});

describe("normalizarPeso", () => {
    it("não deixa sobra de ponto flutuante", () => {
        expect(normalizarPeso(0.1 + 0.2)).toBe(0.3);
    });
});

describe("montarConta", () => {
    const alvo = { numero: NumeroAgenteEnum.DEFESA };
    const base = [{ origem: "Base", valor: 10 }];

    it("soma a base e os bônus do número, e ignora os de outro número", () => {
        const conta = montarConta({
            alvo, base, bonus: [
                { numero: NumeroAgenteEnum.DEFESA, origem: "Escudo", valor: 2 },
                { numero: NumeroAgenteEnum.ESQUIVAR, origem: "Passo Leve", valor: 5 },
            ],
        });
        expect(conta).toEqual({ total: 12, parcelas: [...base, { origem: "Escudo", valor: 2 }] });
    });

    it("separa o mesmo número por atributo", () => {
        const conta = montarConta({
            alvo: { numero: NumeroAgenteEnum.DADOS_TESTE, atributo: AtributoEnum.LUTA },
            base: [],
            bonus: [AtributoEnum.LUTA, AtributoEnum.VIGOR].map((atributo) =>
                ({ numero: NumeroAgenteEnum.DADOS_TESTE, atributo, origem: "Bônus", valor: 1 })),
        });
        expect(conta.total).toBe(1);
    });

    it("põe o ajuste por último e guarda só a diferença: regra 100, ajuste −10, mostra 90", () => {
        const ajustes = [{ ...alvo, diferenca: -10 }];
        const conta = montarConta({ alvo, base: [{ origem: "Regra", valor: 100 }], ajustes });
        expect(conta.total).toBe(90);
        expect(conta.parcelas.at(-1)).toEqual({ origem: "Ajuste", valor: -10 });

        const depois = montarConta({ alvo, base: [{ origem: "Regra", valor: 130 }], ajustes });
        expect(depois.total).toBe(120);
    });

    it("aplica o piso antes do ajuste e o mostra na conta", () => {
        const conta = montarConta({
            alvo, base: [{ origem: "Base", valor: -3 }], minimo: 0,
            ajustes: [{ ...alvo, diferenca: 2 }],
        });
        expect(conta.total).toBe(2);
        expect(somarParcelas(conta.parcelas)).toBe(conta.total);
    });
});
