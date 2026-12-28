import { describe, expect, it } from "vitest";

import { AMPLIFICADORES } from "../amplificadores";
import {
    AmplificadorEnum, CategoriaItemEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, ModificacaoEnum,
    MoldeDomEnum,
} from "../enums";
import { ITENS, MODIFICACOES, NOME_CATEGORIA_ITEM, NOME_MODIFICACAO } from "../equipamento";
import { NOME_MOLDE_DOM } from "../fragmentos";
import { HABILIDADES } from "../habilidades";
import { MAESTRIAS } from "../maestrias";
import { lerLivro, lerSecao, lerTabelas, limparTexto } from "../_livro/livro";
import {
    TEXTOS_AMPLIFICADORES, TEXTOS_HABILIDADES, TEXTOS_ITENS, TEXTOS_MAESTRIAS,
    TEXTOS_MODIFICACOES, TEXTOS_MOLDES,
} from ".";

const REFAZER = "Texto velho: rode `npm run regras:textos-v5`.";

/** Parágrafos do livro, com as linhas de cada um separadas. */
const PARAGRAFOS = lerLivro().join("\n").split(/\n\s*\n/)
    .map((paragrafo) => paragrafo.split("\n").map(limparTexto).join("\n"));

const TABELAS = Object.values(NOME_CATEGORIA_ITEM)
    .flatMap((titulo) => lerTabelas(lerSecao(titulo)));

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

    it.each(Object.values(ItemEnum))("item %s", (item) => {
        const { nome } = ITENS[item];
        const tabela = TABELAS
            .find((linhas) => linhas.some(([primeira]) => primeira === nome))!;
        const coluna = tabela[0].findIndex((titulo) =>
            ["Efeito", "Propriedade", "Espaços e efeito"].includes(titulo));
        const texto = tabela.find(([primeira]) => primeira === nome)![coluna];
        expect(TEXTOS_ITENS[item] ?? "—", REFAZER).toBe(texto ?? "—");
    });

    it.each(Object.values(AmplificadorEnum))("Amplificador %s", (amplificador) => {
        const [tabela] = lerTabelas(lerSecao("Lista de Amplificadores"));
        const { nome } = AMPLIFICADORES[amplificador];
        const linha = tabela.find(([primeira]) => primeira === nome);
        expect(TEXTOS_AMPLIFICADORES[amplificador], REFAZER).toBe(linha![1]);
    });

    it("os moldes de Dom, na ordem do livro e sem as tabelas", () => {
        const texto = lerSecao("Dom").filter((linha) => !linha.startsWith("|"))
            .map((linha) => limparTexto(linha).replace(/^- /, "")).filter(Boolean).join("\n");
        const juntos = Object.values(MoldeDomEnum)
            .map((molde) => `${NOME_MOLDE_DOM[molde]}. ${TEXTOS_MOLDES[molde]}`).join("\n");
        const inicio = texto.indexOf("Dano. Soma");
        expect(juntos, REFAZER).toBe(texto.slice(inicio, texto.indexOf("\nMódulo Zero.", inicio)));
    });

    it.each(Object.values(CategoriaItemEnum))("modificações em %s", (categoria) => {
        const secao = lerSecao(NOME_CATEGORIA_ITEM[categoria]).map(limparTexto);
        for (const modificacao of Object.keys(MODIFICACOES[categoria]) as ModificacaoEnum[]) {
            const nome = NOME_MODIFICACAO[modificacao];
            const titulo = secao.findIndex((linha, indice) =>
                linha.split(" · ").includes(nome) && /^■[■□]*$/.test(secao[indice + 2]));
            const fim = secao.findIndex((linha, indice) =>
                indice > titulo && linha.startsWith("Bloqueia:"));
            const corpo = secao.slice(titulo + 3, fim).filter(Boolean).join("\n");
            const doLivro = secao[titulo] === nome ? corpo : `${secao[titulo]}: ${corpo}`;
            expect(TEXTOS_MODIFICACOES[categoria]![modificacao], `${nome}. ${REFAZER}`)
                .toBe(doLivro);
            expect(corpo.length, nome).toBeGreaterThan(10);
        }
    });
});
