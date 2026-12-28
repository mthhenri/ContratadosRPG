import { describe, expect, it } from "vitest";

import { criarRegraOrigem } from "./origem-permitida";

const V4 = "https://contratados-rpg.pages.dev";
const V5 = "https://v5-contratados-rpg.pages.dev";

describe("criarRegraOrigem", () => {
    it("aceita os dois sites e as prévias de cada um", () => {
        const permitida = criarRegraOrigem([V4, V5]);

        for (const origem of [
            V4,
            V5,
            "https://a1b2c3.contratados-rpg.pages.dev",
            "https://a1b2c3.v5-contratados-rpg.pages.dev",
        ]) {
            expect(permitida(origem), origem).toBe(true);
        }
    });

    it("aceita pedido sem origem", () => {
        expect(criarRegraOrigem([V4])(undefined)).toBe(true);
    });

    it("com um endereço só, como em produção hoje, não aceita o outro", () => {
        const permitida = criarRegraOrigem([V4]);

        expect(permitida(V4)).toBe(true);
        expect(permitida("https://a1b2c3.contratados-rpg.pages.dev")).toBe(true);
        expect(permitida(V5)).toBe(false);
    });

    it.each([
        "https://exemplo.com",
        "http://contratados-rpg.pages.dev",
        "https://contratados-rpg.pages.dev.exemplo.com",
        "https://outro-contratados-rpg.pages.dev",
        "https://a.b.contratados-rpg.pages.dev",
        "https://contratados-rpgxpages.dev",
        "null",
    ])("recusa %s", (origem) => {
        expect(criarRegraOrigem([V4, V5])(origem)).toBe(false);
    });

    it("endereço local não libera prévia", () => {
        const permitida = criarRegraOrigem(["http://localhost:4300", "http://localhost:4301"]);

        expect(permitida("http://localhost:4301")).toBe(true);
        expect(permitida("http://localhost:4302")).toBe(false);
        expect(permitida("https://a.localhost:4300")).toBe(false);
    });
});
