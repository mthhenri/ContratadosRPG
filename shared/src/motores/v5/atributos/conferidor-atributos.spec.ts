import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { cabeNaCriacao, ConferidorAtributos } from "./conferidor-atributos";
import type { Atributos } from "./calculador-atributos";

const LIVRO = lerTexto("Atributos");

// O Guerreiro do Nível 0: 1 em tudo, 2 do arquétipo (Luta e Força) e 4 livres.
const CRIACAO = criarAtributos({ LUTA: 3, FORCA: 2, VIGOR: 2, DESTREZA: 2, SENTIDOS: 2 });

const DO_ZERO = { classe: 2, nivel: 0, treinamento: 0, instrutor: 0, temMaestria: false };

const conferirCriacao = (atributos: Atributos, herdados?: number): readonly string[] =>
    new ConferidorAtributos(atributos).conferirCriacao({ classe: 2, herdados });

describe("conferirCriacao — livro, Atributos", () => {
    it("são 4 pontos livres além do 1 de cada atributo, e os do arquétipo", () => {
        expect(LIVRO).toContain("Você possui 4 pontos para distribuir");

        expect(conferirCriacao(CRIACAO)).toEqual([]);

        expect(conferirCriacao({ ...CRIACAO, SENTIDOS: 1 }))
            .toEqual(["Falta distribuir 1 ponto da criação."]);

        expect(conferirCriacao({ ...CRIACAO, SOCIAL: 2, INTELECTO: 2 }))
            .toEqual(["2 pontos a mais que os da criação."]);
    });

    it("os pontos de quem veio antes entram na conta", () => {
        const comTreino = { ...CRIACAO, SOCIAL: 2 };

        expect(conferirCriacao(comTreino, 1)).toEqual([]);
        expect(conferirCriacao(comTreino)).toHaveLength(1);
    });

    it("um atributo vai até 3, e os demais, até 2", () => {
        expect(LIVRO).toContain("sendo o valor máximo de 3 pontos em um único atributo");
        expect(LIVRO).toContain("os demais podem ter até 2");

        expect(cabeNaCriacao(CRIACAO)).toBe(true);
        expect(cabeNaCriacao(criarAtributos({ LUTA: 3, FORCA: 3 }))).toBe(false);
        expect(cabeNaCriacao(criarAtributos({ LUTA: 4 }))).toBe(false);

        expect(conferirCriacao({ ...CRIACAO, FORCA: 3, SENTIDOS: 1 }))
            .toEqual(["Na criação, um atributo vai até 3, e os demais, até 2."]);
    });

    it("só um atributo pode ser zerado, e nenhum passa de 0 para baixo", () => {
        expect(LIVRO).toContain("Você pode zerar um atributo");

        const umZerado = { ...CRIACAO, SOCIAL: 0, INTELECTO: 2 };

        expect(conferirCriacao(umZerado)).toEqual([]);

        expect(conferirCriacao({ ...umZerado, MEDICINA: 0, PONTARIA: 2 }))
            .toEqual(["Só um atributo pode ser zerado na criação."]);

        expect(conferirCriacao({ ...umZerado, SOCIAL: -1, PONTARIA: 2 }))
            .toEqual(["Na criação, nenhum atributo fica abaixo de 0."]);
    });
});

describe("conferirNiveis — livro, Níveis e Melhorias de Agente", () => {
    // Do Nível 1 ao 4: 1 + 2 + 1 + 2.
    const NIVEL_4 = { criacao: CRIACAO, nivel: 4, temMaestria: false };
    const COM_SEIS = { ...CRIACAO, LUTA: 6, VIGOR: 4, SOCIAL: 2 };

    it("cobra os pontos da tabela, e a Maestria gasta 2 deles", () => {
        const conferidor = new ConferidorAtributos(COM_SEIS);

        expect(conferidor.conferirNiveis(NIVEL_4)).toEqual([]);

        expect(conferidor.conferirNiveis({ ...NIVEL_4, temMaestria: true }))
            .toEqual(["2 pontos a mais que os dos Níveis."]);

        expect(conferidor.conferirNiveis({ ...NIVEL_4, nivel: 5 }))
            .toEqual(["Falta distribuir 1 ponto dos Níveis."]);
    });

    it("nenhum atributo passa de 6 nem fica abaixo da criação", () => {
        expect(LIVRO).toContain("passa a ser de 6 pontos depois dela");

        const acima = new ConferidorAtributos({ ...COM_SEIS, LUTA: 7, SOCIAL: 1 });
        const abaixo = new ConferidorAtributos({ ...COM_SEIS, FORCA: 1, SOCIAL: 3 });

        expect(acima.conferirNiveis(NIVEL_4)).toEqual(["Nenhum atributo passa de 6."]);
        expect(abaixo.conferirNiveis(NIVEL_4))
            .toEqual(["Um atributo está abaixo do valor da criação."]);
    });
});

describe("conferirTotal — a ficha pronta, que não guarda a criação", () => {
    const conferir = (atributos: Atributos, mudancas = {}): readonly string[] =>
        new ConferidorAtributos(atributos).conferirTotal({ ...DO_ZERO, ...mudancas });

    it("junta a criação, os Níveis, quem veio antes e a Maestria numa conta só", () => {
        expect(conferir(CRIACAO)).toEqual([]);
        expect(conferir({ ...CRIACAO, VIGOR: 4 }, { nivel: 2, temMaestria: false })).toEqual([
            "Falta distribuir 1 ponto do agente.",
        ]);
        expect(conferir({ ...CRIACAO, VIGOR: 4 }, { treinamento: 1, instrutor: 1 })).toEqual([]);
        expect(conferir({ ...CRIACAO, VIGOR: 3 }, { nivel: 2, temMaestria: true })).toEqual([]);
    });

    it("no Nível 20, são os pontos de toda a tabela do livro", () => {
        const [tabela] = lerTabelas(lerSecao("Níveis e Melhorias de Agente"));

        const pontos = tabela.slice(1)
            .flatMap((linha) => [linha[1], linha[4]])
            .map((celula) => Number(/^\+(\d)/.exec(celula ?? "")?.[1] ?? 0))
            .reduce((soma, valor) => soma + valor, 0);

        expect(pontos).toBe(30);

        // 16 da criação + 30 dos Níveis = 46.
        const noVinte = criarAtributos({
            LUTA: 6, FORCA: 6, VIGOR: 6, DESTREZA: 6, SENTIDOS: 6, PONTARIA: 6, VONTADE: 6,
            SOCIAL: 2,
        });

        expect(conferir(noVinte, { nivel: 20 })).toEqual([]);
    });

    it("aponta o que passa de 6, o segundo zerado e o negativo", () => {
        expect(conferir({ ...CRIACAO, LUTA: 7 }, { nivel: 3 }))
            .toEqual(["Nenhum atributo passa de 6."]);

        expect(conferir({ ...CRIACAO, SOCIAL: 0, INTELECTO: 0 }, { nivel: 0 })).toEqual([
            "Só um atributo pode ser zerado.", "Falta distribuir 2 pontos do agente.",
        ]);

        expect(conferir({ ...CRIACAO, SOCIAL: -1, INTELECTO: 3 }))
            .toEqual(["Nenhum atributo fica abaixo de 0."]);
    });
});
