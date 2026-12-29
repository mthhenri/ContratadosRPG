import { describe, expect, it } from "vitest";

import { ItemEnum, PatenteEnum } from "../enums";
import { LeitorModificacoes, type ItemModificado } from "./leitor-modificacoes";

const { AGENTE, LIDER_OPERACIONAL, VETERANO } = PatenteEnum;

/** O que não fecha num item com estas modificações. */
function conferir(
    item: ItemEnum, modificacoes: ItemModificado["modificacoes"], patente: PatenteEnum,
    parcial: Partial<ItemModificado> = {},
): readonly string[] {
    return new LeitorModificacoes({ item, modificacoes, ...parcial }).listarProblemas(patente);
}

describe("modificações de um item — livro, Modificações e Restrições entre Modificações", () => {
    it("diz em texto o que não fecha", () => {
        const { PISTOLA, COLETE_DE_KEVLAR } = ItemEnum;

        expect(conferir(PISTOLA, { BLINDADA: 2 }, LIDER_OPERACIONAL))
            .toEqual(["Pistola não aceita Blindada."]);
        expect(conferir(PISTOLA, { POTENCIA: 1 }, LIDER_OPERACIONAL))
            .toEqual(["Potência vai de 2 a 3."]);
        expect(conferir(PISTOLA, { CALIBRE: 2 }, AGENTE)).toEqual(["Agente usa até 1 de Calibre."]);
        expect(conferir(COLETE_DE_KEVLAR, { REVESTIDA: 1, BLINDADA: 2 }, LIDER_OPERACIONAL))
            .toEqual(["Revestida bloqueia Blindada."]);
    });

    it("conta uma vaga por empilhamento", () => {
        const sete = { POTENCIA: 2, CALIBRE: 2, MIRA_DOT: 2, TATICA: 1 };

        expect(conferir(ItemEnum.PISTOLA, sete, VETERANO)).toEqual(["Pistola usa 7 vagas de 6."]);
    });

    it("a herança não olha nada, e o explosivo montado só não olha a patente", () => {
        const { GRANADA_DE_MAO, PISTOLA } = ItemEnum;

        expect(conferir(PISTOLA, { BLINDADA: 9 }, AGENTE, { heranca: true })).toEqual([]);
        expect(conferir(GRANADA_DE_MAO, { POTENTE: 3 }, AGENTE, { montado: true })).toEqual([]);
        expect(conferir(GRANADA_DE_MAO, { POTENTE: 4 }, AGENTE, { montado: true }))
            .toEqual(["Potente vai de 1 a 3."]);
    });
});
