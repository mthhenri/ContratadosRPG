import { describe, expect, it } from "vitest";

import { criarItem } from "../_livro/itens";
import { lerTexto } from "../_livro/livro";
import { AtributoEnum, ItemEnum, NumeroAgenteEnum, TipoDanoEnum } from "../enums";
import { CalculadorEquipamento } from "./calculador-equipamento";
import type { ItemAgente } from "./item-agente";

/** Quanto os itens somam de resistência a um tipo. */
function somarResistencia(itens: readonly ItemAgente[], tipo: TipoDanoEnum): number {
    return new CalculadorEquipamento({ itens }).listarBonus()
        .filter(({ tipoDano }) => tipoDano === tipo)
        .reduce((total, { valor }) => total + valor, 0);
}

describe("bônus do equipamento — livro, Proteções", () => {
    it("segue o exemplo do livro: 9 da Armadura e 5 do Escudo-Barreira", () => {
        expect(lerTexto("Proteções")).toContain(
            "Armadura Pesada com Blindada 2 (9) e Escudo-Barreira (5): 14 de resistência",
        );

        const itens = [
            criarItem(ItemEnum.ARMADURA_PESADA, { modificacoes: { BLINDADA: 2 } }),
            criarItem(ItemEnum.ESCUDO_BARREIRA_MOVEL),
        ];

        expect(somarResistencia(itens, TipoDanoEnum.FISICO)).toBe(14);
        expect(somarResistencia(itens, TipoDanoEnum.BALISTICO)).toBe(14);
    });

    it("a Armadura Pesada tira 1 dado de Destreza e 2 da Esquiva", () => {
        const { DADOS_TESTE, ESQUIVAR } = NumeroAgenteEnum;
        const itens = [criarItem(ItemEnum.ARMADURA_PESADA)];
        const bonus = new CalculadorEquipamento({ itens }).listarBonus();
        const origem = "Armadura Pesada";

        expect(bonus).toContainEqual(
            { numero: DADOS_TESTE, atributo: AtributoEnum.DESTREZA, origem, valor: -1 },
        );
        expect(bonus).toContainEqual({ numero: ESQUIVAR, origem, valor: -2 });
    });

    it("de cada lugar do corpo, conta só o que soma mais", () => {
        const itens = [
            criarItem(ItemEnum.COLETE_DE_KEVLAR), criarItem(ItemEnum.ESCUDO_LEVE),
            criarItem(ItemEnum.ESCUDO_PESADO),
        ];

        expect(somarResistencia(itens, TipoDanoEnum.BALISTICO)).toBe(3 + 3);
    });

    it("quebrado ou guardado, o item não soma nada", () => {
        const colete = criarItem(ItemEnum.COLETE_DE_KEVLAR);

        expect(somarResistencia([{ ...colete, quebrado: true }], TipoDanoEnum.FISICO)).toBe(0);
        expect(somarResistencia([{ ...colete, emUso: false }], TipoDanoEnum.FISICO)).toBe(0);
    });
});
