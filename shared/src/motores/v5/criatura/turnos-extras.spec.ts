import { describe, expect, it } from "vitest";

import { intercalarTurnos } from "./turnos-extras";

/** "C3 A B" é uma criatura de três turnos e dois agentes, já na ordem da Iniciativa. */
function intercalar(ordem: string): string {
    const quem = ordem.split(" ").map((texto) => ({
        id: texto[0], turnos: Number(texto[1] ?? 1),
    }));

    return intercalarTurnos(quem).map(({ id }) => id).join(" ");
}

describe("intercalarTurnos — Guia, Intercalação na Iniciativa", () => {
    it("segue o exemplo: a Dupla age, o Agente A age, ela age de novo e o Agente B age", () => {
        expect(intercalar("C2 A B")).toBe("C A C B");
    });

    it("espalha a Tríplice e a Frenética entre os turnos dos agentes", () => {
        expect(intercalar("C3 A B D")).toBe("C A C B C D");
        expect(intercalar("C4 A B D E")).toBe("C A C B C D C E");
        expect(intercalar("A C2 B D")).toBe("A C B C D");
    });

    it("o que não cabe fica no fim da rodada", () => {
        expect(intercalar("A B C2")).toBe("A B C C");
        expect(intercalar("C4 A")).toBe("C A C C C");
    });

    it("duas criaturas não disputam o mesmo lugar", () => {
        expect(intercalar("C2 D2 A B")).toBe("C D C A D B");
    });

    it("sem Cadência, a ordem não muda, e cada turno sabe o seu número", () => {
        expect(intercalar("A B C")).toBe("A B C");
        expect(intercalarTurnos([])).toEqual([]);
        expect(intercalarTurnos([{ id: "C", turnos: 2 }, { id: "A", turnos: 1 }])).toEqual([
            { id: "C", numero: 1 }, { id: "A", numero: 1 }, { id: "C", numero: 2 },
        ]);
    });
});
