import { describe, expect, it } from "vitest";
import {
    ArquetipoEnum as ArquetipoAntigoEnum, ClasseEnum as ClasseAntigaEnum,
} from "../enums";
import { trazerFicha, traduzirFormacao, type FichaAntigaDto } from "./trazer-ficha";
import {
    ArquetipoEnum, AtributoEnum, ClasseEnum, PatenteEnum,
} from "./v5/enums";
import { calcularAgente } from "./v5/ficha";
import { conferirFicha, criarFichaVazia, montarAgente } from "./v5/gravacao";

/** Um agente inventado, com um valor diferente em cada atributo que dá para trocar por engano. */
const ANTIGA: FichaAntigaDto = {
    classe: ClasseAntigaEnum.COMBATENTE,
    arquetipo: ArquetipoAntigoEnum.LUTADOR,
    nivel: 7,
    prestigio: 40,
    atributos: {
        destreza: 2, forca: 4, luta: 5, pontaria: 0, vigor: 3, intelecto: 1, medicina: -1,
        sentidos: 6, social: 7, vontade: 8,
    },
    dinheiro: 1234,
    historia: "Uma história.",
    anotacoes: "Uma anotação.",
};
const trazer = (mudanca: Partial<FichaAntigaDto> = {}, nome = "Agente de Prova") =>
    trazerFicha({ nome, cor: "#aabbcc", dados: { ...ANTIGA, ...mudanca } })!;

describe("trazer uma ficha da 4.1.4 (m14-02)", () => {
    it("copia o que é igual nos dois sistemas", () => {
        const { nome, cor, escolhas, estado, textos } = trazer();
        expect({ nome, cor }).toEqual({ nome: "Agente de Prova", cor: "#aabbcc" });
        expect(escolhas.nivel).toBe(7);
        expect(escolhas.atributos).toEqual({
            [AtributoEnum.DESTREZA]: 2, [AtributoEnum.FORCA]: 4, [AtributoEnum.LUTA]: 5,
            [AtributoEnum.PONTARIA]: 0, [AtributoEnum.VIGOR]: 3, [AtributoEnum.INTELECTO]: 1,
            [AtributoEnum.MEDICINA]: -1, [AtributoEnum.SENTIDOS]: 6, [AtributoEnum.SOCIAL]: 7,
            [AtributoEnum.VONTADE]: 8,
        });
        expect(estado).toMatchObject({ prestigio: 40, dinheiro: 1234 });
        expect(textos).toEqual({
            aparencia: "", historia: "Uma história.", anotacoes: "Uma anotação.",
        });
    });

    it("a Vida e a Energia vêm cheias, pela regra nova", () => {
        const ficha = trazer();
        const { vidaMaxima, energiaMaxima } = calcularAgente(montarAgente(ficha));
        expect(ficha.estado.vidaAtual).toBe(vidaMaxima.total);
        expect(ficha.estado.energiaAtual).toBe(energiaMaxima.total);
        expect(vidaMaxima.total).toBeGreaterThan(0);
    });

    it("nada do que se monta à mão vem marcado", () => {
        const vazia = criarFichaVazia("");
        const { escolhas, estado, ajustes } = trazer();
        const { formacao, nivel, atributos, ...aMao } = vazia.escolhas;
        expect([formacao, nivel, atributos]).toHaveLength(3);
        expect(escolhas).toMatchObject(aMao);
        expect(estado).toEqual({
            ...vazia.estado, prestigio: 40, dinheiro: 1234, patente: estado.patente,
            vidaAtual: estado.vidaAtual, energiaAtual: estado.energiaAtual,
        });
        expect(ajustes).toEqual([]);
    });

    it.each([
        [ArquetipoAntigoEnum.LUTADOR, ArquetipoEnum.GUERREIRO],
        [ArquetipoAntigoEnum.MERCENARIO, ArquetipoEnum.ARTILHEIRO],
        [ArquetipoAntigoEnum.ACADEMICO, ArquetipoEnum.ANALISTA],
    ])("%s vira %s", (antigo, novo) => {
        expect(trazer({ arquetipo: antigo }).escolhas.formacao.arquetipo).toBe(novo);
    });

    it("os outros arquétipos e as classes têm o mesmo código", () => {
        const mudaram = [
            ArquetipoAntigoEnum.LUTADOR, ArquetipoAntigoEnum.MERCENARIO,
            ArquetipoAntigoEnum.ACADEMICO,
        ];
        for (const arquetipo of Object.values(ArquetipoAntigoEnum)) {
            if (mudaram.includes(arquetipo)) continue;
            expect(traduzirFormacao({ classe: ClasseAntigaEnum.SUPORTE, arquetipo }))
                .toEqual({ classe: ClasseEnum.SUPORTE, arquetipo });
        }
        for (const classe of Object.values(ClasseAntigaEnum)) {
            if (classe === ClasseAntigaEnum.CIVIL) continue;
            expect(traduzirFormacao({ classe, arquetipo: null })).toEqual({ classe, arquetipo: null });
        }
    });

    it("o Civil não vem", () => {
        const civil = { ...ANTIGA, classe: ClasseAntigaEnum.CIVIL, arquetipo: null };
        expect(trazerFicha({ nome: "Civil", cor: null, dados: civil })).toBeNull();
    });

    it.each([[-1, PatenteEnum.AGENTE], [0, PatenteEnum.AGENTE]])(
        "o Prestígio %i dá a Patente inicial", (prestigio, patente) => {
            expect(trazer({ prestigio }).estado).toMatchObject({ prestigio, patente });
        });

    it("um valor que a 5.0.0 não aceita entra no limite dela", () => {
        const ficha = trazer({
            dinheiro: 10.5, nivel: 33, historia: "a".repeat(50000), anotacoes: undefined,
            atributos: { ...ANTIGA.atributos, forca: 500 },
        }, "N".repeat(200));
        expect(conferirFicha(ficha)).toBeNull();
        expect(ficha.nome).toHaveLength(120);
        expect(ficha.escolhas.nivel).toBe(20);
        expect(ficha.estado.dinheiro).toBe(11);
        expect(conferirFicha(trazer({ dinheiro: undefined }))).toBeNull();
    });
});
