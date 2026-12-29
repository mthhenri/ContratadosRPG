import { describe, expect, it } from "vitest";

import { AtributoEnum, MelhoriaNivelEnum } from "../enums";
import { criarAtributos } from "../_livro/atributos";
import { lerSecao, lerTabelas } from "../_livro/livro";
import { contarPontosAtributo, converterAtributoEmDados } from "./atributos";
import { ConferidorAtributos } from "./conferidor-atributos";
import { calcularPontosAtributo, contarMelhorias } from "./niveis";
import { NIVEIS_AGENTE, NIVEL_MAXIMO } from "./niveis.dados";

describe("converterAtributoEmDados — livro, Atributos", () => {
    it.each([[-2, -2], [-1, -1], [0, 0], [1, 1], [2, 2], [3, 2], [4, 3], [5, 3], [6, 4]])(
        "atributo %i dá %i dados", (atributo, dados) => {
            expect(converterAtributoEmDados(atributo)).toBe(dados);
        });
});

describe("NIVEIS_AGENTE — livro, Níveis e Melhorias de Agente", () => {
    const TEXTO: Readonly<Record<MelhoriaNivelEnum, RegExp>> = {
        [MelhoriaNivelEnum.INICIAL]: /Habilidades Iniciais/,
        [MelhoriaNivelEnum.CLASSE_OU_ARQUETIPO]: /^1 habilidade de Classe ou Arquétipo/,
        [MelhoriaNivelEnum.GERAL]: /^1 habilidade Geral$/,
        [MelhoriaNivelEnum.OUTRA_CLASSE_OU_ARQUETIPO]: /^1 habilidade de Outra classe/,
        [MelhoriaNivelEnum.FORTIFICACAO]: /^Fortificação de Personalidade$/,
    };

    it("tem os 21 Níveis da tabela, com os mesmos pontos e melhorias", () => {
        const [tabela] = lerTabelas(lerSecao("Níveis e Melhorias de Agente"));
        const linhas = tabela.slice(1).flatMap((celulas) => [celulas.slice(0, 3), celulas.slice(3)])
            .filter(([nivel]) => nivel !== "");
        expect(linhas).toHaveLength(NIVEL_MAXIMO + 1);
        for (const [nivel, pontos, melhoria] of linhas) {
            const linha = NIVEIS_AGENTE[Number(nivel)];
            expect(linha.nivel).toBe(Number(nivel));
            expect(linha.pontosAtributo).toBe(Number(/\+(\d)/.exec(pontos)?.[1] ?? 0));
            expect(melhoria).toMatch(TEXTO[linha.melhoria]);
        }
    });

    it("soma 30 pontos de atributo até o Nível 20 e nenhum no Nível 0", () => {
        expect([0, 1, 2, 7, 20].map(calcularPontosAtributo)).toEqual([0, 1, 3, 10, 30]);
    });

    it("conta 8 de classe, 6 gerais, 4 de outra classe e 2 Fortificações até o Nível 20", () => {
        expect(contarMelhorias(20, MelhoriaNivelEnum.CLASSE_OU_ARQUETIPO)).toBe(8);
        expect(contarMelhorias(20, MelhoriaNivelEnum.GERAL)).toBe(6);
        expect(contarMelhorias(20, MelhoriaNivelEnum.OUTRA_CLASSE_OU_ARQUETIPO)).toBe(4);
        expect(contarMelhorias(20, MelhoriaNivelEnum.FORTIFICACAO)).toBe(2);
        expect(contarMelhorias(0, MelhoriaNivelEnum.GERAL)).toBe(0);
    });
});

describe("ConferidorAtributos, criação — livro, Atributos", () => {
    const pontos = { classe: 2 };

    it("aceita 4 pontos livres e 2 do arquétipo, com um atributo em 3 e os demais até 2", () => {
        const atributos = criarAtributos({ LUTA: 3, VIGOR: 2, FORCA: 2, DESTREZA: 2, SENTIDOS: 2 });
        expect(new ConferidorAtributos(atributos).conferirCriacao(pontos)).toEqual([]);
    });

    it("aceita zerar um atributo para ganhar mais 1 ponto, e só um", () => {
        const um = criarAtributos({
            LUTA: 3, VIGOR: 2, FORCA: 2, DESTREZA: 2, SENTIDOS: 2, VONTADE: 2, SOCIAL: 0,
        });
        expect(new ConferidorAtributos(um).conferirCriacao(pontos)).toEqual([]);
        const dois = { ...um, MEDICINA: 0, PONTARIA: 2 };
        expect(new ConferidorAtributos(dois).conferirCriacao(pontos)).toHaveLength(1);
    });

    it("acusa soma errada e dois atributos em 3", () => {
        const atributos = criarAtributos({ LUTA: 3, VIGOR: 3, FORCA: 2, DESTREZA: 2, SENTIDOS: 2 });
        expect(new ConferidorAtributos(atributos).conferirCriacao(pontos)).toHaveLength(2);
    });

    it("conta os pontos extras do sucessor", () => {
        const atributos = criarAtributos({
            LUTA: 3, VIGOR: 2, FORCA: 2, DESTREZA: 2, SENTIDOS: 2, VONTADE: 2,
        });
        expect(new ConferidorAtributos(atributos).conferirCriacao({ ...pontos, herdados: 1 }))
            .toEqual([]);
    });
});

describe("ConferidorAtributos, Níveis", () => {
    const criacao = criarAtributos({ LUTA: 3 });

    it("fecha os pontos do Nível, com a Maestria valendo 2", () => {
        const atributos = { ...criacao, LUTA: 6 };
        const conferidor = new ConferidorAtributos(atributos);
        expect(conferidor.conferirNiveis({ criacao, nivel: 2, temMaestria: false })).toEqual([]);
        expect(conferidor.conferirNiveis({ criacao, nivel: 3, temMaestria: false }))
            .toHaveLength(1);
        const comMaestria = { ...atributos, VIGOR: 2 };
        expect(new ConferidorAtributos(comMaestria).conferirNiveis({
            criacao, nivel: 4, temMaestria: true,
        })).toEqual([]);
    });

    it("acusa atributo acima de 6 e abaixo da criação", () => {
        const atributos = { ...criacao, LUTA: 7, VIGOR: 0 };
        expect(new ConferidorAtributos(atributos).conferirNiveis({
            criacao, nivel: 2, temMaestria: false,
        })).toHaveLength(2);
    });
});

const SEM_HERANCA = { treinamento: 0, instrutor: 0 };

describe("contarPontosAtributo — livro, Atributos, Maestrias e Níveis", () => {
    it("soma a criação e os Níveis, e desconta a Maestria", () => {
        const atributos = criarAtributos({ LUTA: 5, VIGOR: 4, FORCA: 3, DESTREZA: 3 });
        const dto = { atributos, nivel: 7, bonusCriacao: 2, herdados: SEM_HERANCA };
        const { usados, previstos, acimaDoTeto } =
            contarPontosAtributo({ ...dto, temMaestria: false });
        expect({ usados, previstos: previstos.total, acimaDoTeto })
            .toEqual({ usados: 21, previstos: 26, acimaDoTeto: [] });
        expect(contarPontosAtributo({ ...dto, temMaestria: true }).previstos.total).toBe(24);
    });

    it("diz de onde vieram os pontos do sucessor", () => {
        const { previstos } = contarPontosAtributo({
            atributos: criarAtributos({}), nivel: 0, bonusCriacao: 2, temMaestria: false,
            herdados: { treinamento: 4, instrutor: 3 },
        });
        expect(previstos.total).toBe(23);
        expect(previstos.parcelas.map(({ origem, valor }) => [origem, valor])).toEqual([
            ["1 em cada atributo", 10], ["Pontos livres da criação", 4], ["Classe", 2],
            ["Treinamento", 4], ["Instrutor de Esquadrão", 3],
        ]);
    });

    it("aponta o atributo acima de 6", () => {
        const atributos = criarAtributos({ LUTA: 7, VIGOR: 6 });
        const { acimaDoTeto } = contarPontosAtributo({
            atributos, nivel: 20, bonusCriacao: 2, temMaestria: false, herdados: SEM_HERANCA,
        });
        expect(acimaDoTeto).toEqual([AtributoEnum.LUTA]);
    });
});
