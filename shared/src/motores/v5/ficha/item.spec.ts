import { describe, expect, it } from "vitest";

import { escreverFormula } from "../comum";
import {
    AlcanceEnum, ArquetipoEnum, ClasseEnum, HabilidadeEnum, ItemEnum, TipoDanoEnum,
} from "../enums";
import type { ItemAgenteDto } from "../equipamento";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { calcularAgente } from "./agente";
import type { NumeroItem } from "./calculador-numeros-item";
import type { AgenteCalcularDto } from "./ficha.dtos";
import { calcularNumerosItem } from "./item";

function calcular(
    item: ItemAgenteDto, itens: readonly ItemAgenteDto[] = [],
    parcial: Partial<AgenteCalcularDto> = {},
) {
    const agente: AgenteCalcularDto = {
        classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO, nivel: 7,
        atributos: criarAtributos({ FORCA: 4, MEDICINA: 3 }),
        habilidades: [], vidaAtual: 50, energiaAtual: 50, itens, ...parcial,
    };
    return calcularNumerosItem({ agente, calculado: calcularAgente(agente), item });
}
const escrever = ({ rotulo, valor }: NumeroItem): string =>
    `${rotulo} ${"total" in valor ? valor.total : escreverFormula(valor)}`;

describe("calcularNumerosItem", () => {
    it.each(Object.values(ItemEnum))("%s tem conta, na loja e na ficha", (codigo) => {
        const item = criarItem(codigo);
        expect(calcular(item)).toEqual(calcular(item, [item]));
        for (const { rotulo, valor } of calcular(item).numeros) {
            expect(valor.parcelas.length, rotulo).toBeGreaterThan(0);
        }
    });

    it("a arma guardada mostra o dano que terá em mãos, com a munição dela", () => {
        const pistola = criarItem(ItemEnum.PISTOLA, { emUso: false, quebrado: true });
        const municao = criarItem(ItemEnum.MUNICAO_9MM, {
            armaId: pistola.id, modificacoes: { INSTAVEL: 1 },
        });
        const { alcance, numeros } = calcular(pistola, [pistola, municao]);
        expect(numeros.map(escrever)).toEqual(["Dano 1D6 + 6"]);
        expect(numeros[0].tipos).toEqual([{ tipo: TipoDanoEnum.BALISTICO }]);
        expect(alcance).toBe(AlcanceEnum.CURTO);
    });

    it("a troca de tipo pela metade mostra os dois", () => {
        const { numeros } = calcular(criarItem(ItemEnum.PISTOLA, { modificacoes: { PLASMA: 2 } }));
        expect(numeros[0].tipos.map(({ tipo }) => tipo))
            .toEqual([TipoDanoEnum.BALISTICO, TipoDanoEnum.QUIMICO]);
    });

    it("o Explosivo tem raio, e o Míssil ganha o alcance da Bazuca em mãos", () => {
        const missil = criarItem(ItemEnum.MISSIL);
        expect(calcular(missil)).toMatchObject({ alcance: null, raio: 7 });
        const bazuca = criarItem(ItemEnum.BAZUCA, { modificacoes: { ALCANCE: 2 } });
        expect(() => calcular(missil, [bazuca, missil])).not.toThrow();
        expect(calcular(criarItem(ItemEnum.GRANADA_DE_FUMACA)).numeros).toEqual([]);
    });

    it("a proteção soma por tipo, com o Tanque; a mochila soma no Inventário", () => {
        const colete = criarItem(ItemEnum.COLETE_DE_KEVLAR, { modificacoes: { REVESTIDA: 1 } });
        const { numeros } = calcular(colete, [], { habilidades: [HabilidadeEnum.TANQUE] });
        expect(numeros.map(escrever))
            .toEqual(["Resistência a Físico 5", "Resistência a Balístico 5"]);
        expect(numeros[0].valor.parcelas.map(({ origem }) => origem))
            .toEqual([
                "Colete de Kevlar", "Revestida (Colete de Kevlar)", "Tanque (Colete de Kevlar)",
            ]);
        expect(calcular(criarItem(ItemEnum.MOCHILA_PEQUENA)).numeros.map(escrever))
            .toEqual(["Inventário 3"]);
    });

    it("o item de cura mostra a cura de quem o carrega", () => {
        expect(calcular(criarItem(ItemEnum.KIT_MEDICO)).numeros.map(escrever))
            .toEqual(["Cura 4D10 + 6"]);
    });
});
