import { describe, expect, it } from "vitest";

import { criarItem } from "../_livro/itens";
import { ItemEnum } from "../enums";
import { ConferidorEquipamento, type EquipamentoConferido } from "./conferidor-equipamento";
import type { ItemAgente } from "./item-agente";

/** O que não fecha no uso destes itens. */
function conferir(
    itens: readonly ItemAgente[], parcial: Partial<EquipamentoConferido> = {},
): readonly string[] {
    return new ConferidorEquipamento({ itens, ...parcial }).listarProblemas();
}

describe("itens em uso — livro, Uso, Durabilidade e Reparo e Armazenamento", () => {
    it("um item de cada lugar do corpo, e a Pochete junto da mochila", () => {
        const { COLETE_LEVE, COLETE_TATICO, MOCHILA_MEDIANA, MOCHILA_PEQUENA, POCHETE } = ItemEnum;

        expect(conferir([criarItem(MOCHILA_MEDIANA), criarItem(POCHETE)])).toEqual([]);
        expect(conferir([criarItem(MOCHILA_MEDIANA), criarItem(MOCHILA_PEQUENA)]))
            .toEqual(["Cada agente usa uma mochila só."]);
        expect(conferir([criarItem(COLETE_LEVE), criarItem(COLETE_TATICO)]))
            .toEqual(["Só uma proteção de Corpo conta por vez."]);
    });

    it("cabe em duas mãos, e a Mão Pesada libera uma só na arma corpo a corpo", () => {
        const comPesada = [criarItem(ItemEnum.ARMA_PESADA), criarItem(ItemEnum.PISTOLA)];
        const comFuzil = [criarItem(ItemEnum.FUZIL_DE_ASSALTO), criarItem(ItemEnum.PISTOLA)];
        const problema = ["Os itens em uso pedem 3 mãos."];

        expect(conferir(comPesada)).toEqual(problema);
        expect(conferir(comPesada, { maoPesada: true })).toEqual([]);
        expect(conferir(comFuzil, { maoPesada: true })).toEqual(problema);
    });

    it("a Pochete guarda até 4 itens e precisa estar em uso", () => {
        const municao = (naPochete: number): ItemAgente =>
            criarItem(ItemEnum.MUNICAO_9MM, { quantidade: 5, naPochete });
        const pochete = criarItem(ItemEnum.POCHETE);

        expect(conferir([pochete, municao(4)])).toEqual([]);
        expect(conferir([pochete, municao(5)])).toEqual(["A Pochete guarda 4 itens, e há 5."]);
        expect(conferir([municao(1)]))
            .toEqual(["Há itens na Pochete, mas nenhuma Pochete em uso."]);
    });
});
