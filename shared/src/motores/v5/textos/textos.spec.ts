import { describe, expect, it } from "vitest";

import { HabilidadeEnum, MaestriaEnum } from "../enums";
import { HABILIDADES } from "../habilidades";
import { MAESTRIAS } from "../maestrias";
import { lerLivro, lerSecao, limparTexto } from "../_livro/livro";
import { TEXTOS_HABILIDADES, TEXTOS_MAESTRIAS } from ".";

const REFAZER = "Texto velho: rode `npm run regras:textos-v5`.";

/** Parágrafos do livro, com as linhas de cada um separadas. */
const PARAGRAFOS = lerLivro().join("\n").split(/\n\s*\n/)
    .map((paragrafo) => paragrafo.split("\n").map(limparTexto).join("\n"));

describe("textos — iguais ao livro", () => {
    it.each(Object.values(HabilidadeEnum))("habilidade %s", (habilidade) => {
        const { nome, inicial } = HABILIDADES[habilidade];
        const paragrafo = PARAGRAFOS.find((texto) =>
            texto.startsWith(`◆ ${nome}${inicial ? " (inicial)" : ""} [`));
        const doLivro = paragrafo?.replace(/^.*?\] /, "").replace(/^.*?\]\n/, "\n");
        expect(TEXTOS_HABILIDADES[habilidade], REFAZER).toBe(doLivro);
        expect(TEXTOS_HABILIDADES[habilidade].length).toBeGreaterThan(10);
    });

    it.each(Object.values(MaestriaEnum))("Maestria %s", (maestria) => {
        const linhas = lerSecao("Maestrias").map(limparTexto);
        const nome = linhas.indexOf(MAESTRIAS[maestria].nome);
        expect(TEXTOS_MAESTRIAS[maestria], REFAZER).toBe(linhas[nome + 2]);
        expect(TEXTOS_MAESTRIAS[maestria].length).toBeGreaterThan(10);
    });
});
