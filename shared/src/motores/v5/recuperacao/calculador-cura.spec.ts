import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente, calcularMaximo, escreverFormula } from "../comum";
import { HabilidadeEnum, ItemEnum } from "../enums";
import { CalculadorCura, type UsoCura } from "./calculador-cura";
import { listarBonusTomados, listarCansacoCarga } from "./itens-tomados";

const { BANDAGEM, POMADA_MEDICA, UNIDADE_MEDICA_PORTATIL } = ItemEnum;

/** A cura de quem tem Medicina 4 e Vigor 2. */
function curar(item: ItemEnum, habilidades: readonly HabilidadeEnum[] = [], uso?: UsoCura): string {
    const atributos = criarAtributos({ MEDICINA: 4, VIGOR: 2 });

    return escreverFormula(new CalculadorCura(item, { atributos, habilidades }).calcular(uso));
}

describe("CalculadorCura — livro, Itens de Cura e Utilização de Itens de Cura", () => {
    it("soma a Medicina tantas vezes quanto o item diz", () => {
        expect(curar(UNIDADE_MEDICA_PORTATIL)).toBe("8D12 + 12");
        expect(curar(BANDAGEM)).toBe("2D6");
    });

    it("na falha, 8D12 + Med × 3 vira 8D10 + Med × 2, e a Pomada vira 3D6", () => {
        expect(curar(UNIDADE_MEDICA_PORTATIL, [], { falha: true })).toBe("8D10 + 8");
        expect(curar(POMADA_MEDICA, [], { falha: true })).toBe("3D6");
    });

    it("o Curandeiro sobe um degrau e, com D12, soma a Medicina", () => {
        const { CURANDEIRO } = HabilidadeEnum;

        expect(curar(BANDAGEM, [CURANDEIRO])).toBe("2D8");
        expect(curar(UNIDADE_MEDICA_PORTATIL, [CURANDEIRO])).toBe("8D12 + 16");
    });

    it("Competente soma a Medicina duas vezes, e Primeiros Socorros, uma", () => {
        const { COMPETENTE, PRIMEIROS_SOCORROS } = HabilidadeEnum;

        expect(curar(BANDAGEM, [COMPETENTE, PRIMEIROS_SOCORROS])).toBe("2D6 + 12");
    });

    it("a Medicina negativa pesa no item, e nunca na habilidade", () => {
        const curador = {
            atributos: criarAtributos({ MEDICINA: -2 }), habilidades: [HabilidadeEnum.COMPETENTE],
        };

        expect(new CalculadorCura(POMADA_MEDICA, curador).calcular().fixo).toBe(-2);
    });

    it("o crítico maximiza os dados", () => {
        const atributos = criarAtributos({ MEDICINA: 4 });
        const cura = new CalculadorCura(POMADA_MEDICA, { atributos }).calcular();

        expect(calcularMaximo(cura)).toBe(28);
    });

    it("recusa o que não é item de cura", () => {
        expect(() => curar(ItemEnum.PISTOLA)).toThrow(RangeError);
    });
});

describe("itens tomados — livro, Outros Itens Medicinais", () => {
    it("cada um soma o seu número, com o Nível e os atributos de quem tomou", () => {
        const agente = new BaseAgente(7, criarAtributos({ VIGOR: 4, VONTADE: 3 }));
        const itens = [
            ItemEnum.ESTIMULANTE_POTENTE, ItemEnum.SOLUCAO_ENERGIZANTE,
            ItemEnum.SUPRESSOR_COGNITIVO, ItemEnum.CARGA_VITAL, ItemEnum.ADRENALINA,
        ];

        expect(listarBonusTomados(agente, itens).map(({ valor }) => valor)).toEqual([8, 3, 2, 5]);
    });

    it("a Carga Vital tira 1 dado de Destreza e de Força depois que acaba", () => {
        expect(listarCansacoCarga().map(({ atributo, valor }) => [atributo, valor]))
            .toEqual([["DESTREZA", -1], ["FORCA", -1]]);
    });
});
