import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { escreverFormula } from "../comum";
import {
    AlcanceEnum, AtributoEnum, CondicaoEnum, ItemEnum, ModificacaoEnum, SubtipoDanoEnum,
} from "../enums";
import type { ItemAgente, Modificacoes } from "../equipamento";
import { CalculadorAtaque } from "./calculador-ataque";
import { CONDICAO_MODIFICACAO } from "./dano.dados";
import type { AtaqueArma } from "./leitor-arma";

// Força 6 e Destreza 4: Corpo de 1D10, com Vigor 4.
const ATRIBUTOS = criarAtributos({ FORCA: 6, DESTREZA: 4, VIGOR: 4 });

/** Um ataque com o item, com estas modificações e o que mais o teste pedir. */
function criarAtaque(
    item: ItemEnum, modificacoes: Modificacoes = {}, extra: Partial<AtaqueArma> = {},
): CalculadorAtaque {
    const arma = criarItem(item, { modificacoes });

    return new CalculadorAtaque({ arma, atributos: ATRIBUTOS, ...extra });
}

/** O dano no jeito do livro, como `2D8 + 6`. */
function escreverDano(ataque: CalculadorAtaque): string {
    return escreverFormula(ataque.calcularDano().formula);
}

describe("o dano da loja — livro, Corpo a Corpo e Armas de Fogo", () => {
    it.each([
        ["Leve", ItemEnum.ARMA_LEVE], ["Mediana", ItemEnum.ARMA_MEDIANA],
        ["Grande", ItemEnum.ARMA_GRANDE], ["Pesada", ItemEnum.ARMA_PESADA],
    ])("%s", (nome, item) => {
        const [tabela] = lerTabelas(lerSecao("Corpo a Corpo"));
        const dano = tabela.find(([titulo]) => titulo === nome)![3];

        const esperado = dano.replace(" [Físico]", "").replace("DES", "4").replace("FOR", "6");

        expect(escreverDano(criarAtaque(item))).toBe(esperado);
    });

    it.each([
        ["Pistola", ItemEnum.PISTOLA], ["Escopeta", ItemEnum.ESCOPETA],
        ["Rifle de Precisão", ItemEnum.RIFLE_DE_PRECISAO],
        ["Metralhadora", ItemEnum.METRALHADORA],
    ])("%s", (nome, item) => {
        const [tabela] = lerTabelas(lerSecao("Armas de Fogo"));
        const dano = tabela.find(([titulo]) => titulo === nome)![3];

        expect(escreverDano(criarAtaque(item))).toBe(dano);
    });
});

describe("as modificações olham a base — livro, Modificações e Akimbo", () => {
    it("o par de Subs e o par de Medianas do exemplo", () => {
        const texto = lerTexto("Akimbo");

        expect(texto).toContain("Total: 2D8 + 2D6 + 24, média 40");
        expect(texto).toContain("Total: 4D8 + 2D6 + 30, média 55");

        const instavel = criarItem(ItemEnum.MUNICAO_10MM, { modificacoes: { INSTAVEL: 2 } });

        const subs = criarAtaque(
            ItemEnum.SUBMETRALHADORA, { AKIMBO: 1, POTENCIA: 2, CALIBRE: 2 }, { municao: instavel },
        );

        const medianas = criarAtaque(
            ItemEnum.ARMA_MEDIANA, { AKIMBO: 1, PESADA: 2, REFORCADA: 2, LETAL: 2 },
        );

        expect(escreverDano(subs)).toBe("2D8 + 2D6 + 24");
        expect(escreverDano(medianas)).toBe("4D8 + 2D6 + 30");
    });

    it("a Veloz tira um dado da arma de D3 e troca o teste e o dano por Destreza", () => {
        expect(lerTexto("Corpo a Corpo")).toContain("perde 1 dado (Leve: 2D3 → 1D3 + DES)");

        const leve = criarAtaque(ItemEnum.ARMA_LEVE, { VELOZ: 1 });

        expect(escreverDano(leve)).toBe("1D3 + 4");
        expect(leve.calcularTeste().atributo).toBe(AtributoEnum.DESTREZA);
        expect(escreverDano(criarAtaque(ItemEnum.ARMA_LEVE, { VELOZ: 2 }))).toBe("2D3 + 4");
    });

    it("a Lacerante e a Perfurante ignoram metade do máximo da base", () => {
        expect(lerTexto("Corpo a Corpo")).toContain("Mediana 6; Grande 8; Pesada 10");
        expect(lerTexto("Munições")).toContain("Pistola 3; Fuzil 4; Rifle 5; Metralhadora 6");

        const lacerar = (item: ItemEnum) =>
            criarAtaque(item, { LACERANTE: 1 }).calcularResistenciaIgnorada().total;

        const { ARMA_GRANDE, ARMA_MEDIANA, ARMA_PESADA } = ItemEnum;

        expect([ARMA_MEDIANA, ARMA_GRANDE, ARMA_PESADA].map(lacerar)).toEqual([6, 8, 10]);

        const municao = criarItem(ItemEnum.MUNICAO_9MM, { modificacoes: { PERFURANTE: 1 } });
        const { FUZIL_DE_ASSALTO, METRALHADORA, PISTOLA, RIFLE_DE_PRECISAO } = ItemEnum;

        const perfurar = (item: ItemEnum) =>
            criarAtaque(item, {}, { municao }).calcularResistenciaIgnorada().total;

        expect([PISTOLA, FUZIL_DE_ASSALTO, RIFLE_DE_PRECISAO, METRALHADORA].map(perfurar))
            .toEqual([3, 4, 5, 6]);
    });

    it("o Acessório de quem não tem dado no Corpo não soma um dado a mais", () => {
        expect(lerTexto("Corpo a Corpo")).toContain("um dado a mais não soma nada");

        const atributos = criarAtributos({ FORCA: 0, VIGOR: 1 });
        const fraco = criarAtaque(
            ItemEnum.ACESSORIO_DE_COMBATE, { REFORCADA: 3 }, { atributos },
        );

        expect(escreverDano(fraco)).toBe("1D3 + 1");
        expect(fraco.obterDadoAtual()).toBeNull();
    });
});

describe("o perfil do item — livro, Escudos e Exóticos", () => {
    it.each([
        ["Escudo Leve", ItemEnum.ESCUDO_LEVE], ["Escudo Médio", ItemEnum.ESCUDO_MEDIO],
        ["Escudo Pesado", ItemEnum.ESCUDO_PESADO],
        ["Escudo-Barreira Móvel", ItemEnum.ESCUDO_BARREIRA_MOVEL],
    ])("%s, com e sem o Combativo", (nome, item) => {
        const [tabela] = lerTabelas(lerSecao("Escudos"));
        const [golpe, inteiro] = tabela.find(([titulo]) => titulo === nome)!.slice(5);
        const comForca = inteiro.replace("FOR", "6");

        expect(escreverDano(criarAtaque(item))).toBe(golpe);
        expect(escreverDano(criarAtaque(item, { COMBATIVO: 1 }))).toBe(comForca);

        // O Arremesso só vale no arremesso.
        expect(escreverDano(criarAtaque(item, { ARREMESSO: 1 }))).toBe(golpe);
        expect(escreverDano(criarAtaque(item, { ARREMESSO: 1 }, { arremesso: true })))
            .toBe(comForca);
    });

    it("arremessado, o escudo testa Força em alcance curto", () => {
        const escudo = criarAtaque(ItemEnum.ESCUDO_LEVE, {}, { arremesso: true });

        expect(escudo.calcularTeste().atributo).toBe(AtributoEnum.FORCA);
        expect(escudo.calcularAlcance()).toBe(AlcanceEnum.CURTO);
    });

    it("o subtipo da compra não troca o da Motosserra, que é Corte", () => {
        const { CORTE, IMPACTO } = SubtipoDanoEnum;

        const obterSubtipo = (item: ItemEnum) => {
            const arma = criarItem(item, { subtipo: IMPACTO });

            return criarAtaque(item, {}, { arma }).calcularDano().tipo?.subtipo;
        };

        expect(obterSubtipo(ItemEnum.ARMA_GRANDE)).toBe(IMPACTO);
        expect(obterSubtipo(ItemEnum.MOTOSSERRA)).toBe(CORTE);
    });
});

describe("as condições do golpe — livro, Condições de Dano e Munições", () => {
    it("cada modificação aplica a condição que o livro diz", () => {
        const { CAUSTICA, FERVENTE, SANGRAMENTO, VENENOSA } = ModificacaoEnum;
        const { CORROIDO, EM_CHAMAS, ENVENENADO } = CondicaoEnum;

        expect(lerTexto("Corpo a Corpo"))
            .toContain("Aplicam Sangramento, Envenenado, Em Chamas e Corroído");

        expect([SANGRAMENTO, VENENOSA, FERVENTE, CAUSTICA].map((nome) =>
            CONDICAO_MODIFICACAO[nome])).toEqual([
            CondicaoEnum.SANGRAMENTO, ENVENENADO, EM_CHAMAS, CORROIDO,
        ]);
    });

    it("o Sobrecarregar mexe só na modificação da arma, e não na igual da munição", () => {
        const { CAUSTICA } = ModificacaoEnum;
        const municao = criarItem(ItemEnum.GASOLINA, { modificacoes: { CAUSTICA: 2 } });

        const calcularDt = (estado: Partial<ItemAgente>, naArma: number) => {
            const arma = criarItem(ItemEnum.MOTOSSERRA, {
                modificacoes: { FAZ_PARTE: 2, CAUSTICA: naArma }, ...estado,
            });

            const condicoes = criarAtaque(ItemEnum.MOTOSSERRA, {}, { arma, municao })
                .listarCondicoes({ intelecto: 20 });

            return condicoes.find(({ condicao }) => condicao === CondicaoEnum.CORROIDO)?.dt;
        };

        // A munição dá +2. A da arma, com 3, dá +5, que dobra para 10.
        expect(calcularDt({ sobrecarregada: CAUSTICA }, 1)).toBe(22);
        expect(calcularDt({ sobrecarregada: CAUSTICA }, 3)).toBe(30);
        expect(calcularDt({ desativada: CAUSTICA }, 3)).toBe(22);
    });
});
