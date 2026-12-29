import { describe, expect, it } from "vitest";

import { avaliarMedoNpc, avaliarPedido, podeContarSegredo } from "./conduta-npc";

const COOPERACOES = [10, 9, 7, 6, 4, 3, 2, 1, 0];

describe("avaliarPedido — Guia, Ele Aceita?", () => {
    it("com 7 ou mais, faz com risco; de 6 a 4, sem risco; com 3 ou menos, cuida de si", () => {
        expect(COOPERACOES.map((cooperacao) => avaliarPedido(cooperacao))).toEqual([
            "FAZ_COM_RISCO", "FAZ_COM_RISCO", "FAZ_COM_RISCO", "FAZ_SEM_RISCO", "FAZ_SEM_RISCO",
            "CUIDA_DE_SI", "CUIDA_DE_SI", "CUIDA_DE_SI", "CUIDA_DE_SI",
        ]);
    });

    it("o pedido que esbarra no que ele teme desce um degrau", () => {
        expect([7, 5, 2].map((cooperacao) => avaliarPedido(cooperacao, true)))
            .toEqual(["FAZ_SEM_RISCO", "CUIDA_DE_SI", "CUIDA_DE_SI"]);
    });
});

describe("podeContarSegredo — Guia, Quer, Teme e Esconde", () => {
    it("só sai com Cooperação 7 ou mais", () => {
        expect(COOPERACOES.filter(podeContarSegredo)).toEqual([10, 9, 7]);
    });
});

describe("avaliarMedoNpc — Guia, Sanidade de NPC", () => {
    it("segue o exemplo: contra DT 20, 7 falha por 13 e deixa marca, e 21 passa", () => {
        expect(avaliarMedoNpc(7, 20)).toBe("QUEBRA_COM_MARCA");
        expect(avaliarMedoNpc(21, 20)).toBeNull();
    });

    it("quebra com qualquer falha, e a marca só vem por 10 ou mais", () => {
        expect([20, 19, 11, 10].map((resultado) => avaliarMedoNpc(resultado, 20)))
            .toEqual([null, "QUEBRA", "QUEBRA", "QUEBRA_COM_MARCA"]);
    });
});
