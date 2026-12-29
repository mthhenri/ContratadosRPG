import { describe, expect, it } from "vitest";

import type { Atributos } from "../atributos";
import { AtributoEnum, CriterioRolagemEnum, SubtipoDanoEnum, TipoDanoEnum } from "../enums";
import { DADOS_MAXIMOS } from "./expressao.dados";
import { LeitorExpressao } from "./leitor-expressao";
import { RoladorDados, type ExpressaoRolada } from "./rolador-dados";

const { MAIOR, PIOR } = CriterioRolagemEnum;

// Luta 4 dá 3 dados de teste. Vigor 0 não dá nenhum.
const ATRIBUTOS: Atributos = {
    [AtributoEnum.DESTREZA]: 3, [AtributoEnum.FORCA]: 5, [AtributoEnum.LUTA]: 4,
    [AtributoEnum.PONTARIA]: 1, [AtributoEnum.VIGOR]: 0, [AtributoEnum.INTELECTO]: 1,
    [AtributoEnum.MEDICINA]: 1, [AtributoEnum.SENTIDOS]: 1, [AtributoEnum.SOCIAL]: 1,
    [AtributoEnum.VONTADE]: -1,
};

/** Um rolador em que os dados saem nesta ordem, e nem um a mais. */
function criarRolador(...valores: readonly number[]): RoladorDados {
    const fila = [...valores];

    return new RoladorDados(() => {
        const valor = fila.shift();

        if (valor === undefined) throw new Error("Rolou dados demais.");

        return valor;
    });
}

/** Rola uma expressão que não se repete, com Nível 7. */
function rolar(
    texto: string, valores: readonly number[] = [], maximizar = false,
): ExpressaoRolada {
    const expressao = new LeitorExpressao(texto);
    const entrada = { expressao, atributos: ATRIBUTOS, nivel: 7, maximizar };

    return criarRolador(...valores).rolarExpressao(entrada)[0];
}

describe("RoladorDados: teste — livro, Testes e Crítico", () => {
    it("fica com o maior dado e soma o valor fixo", () => {
        const teste = criarRolador(7, 15, 2).rolarTeste({ dados: 3, valorFixo: 4 });

        expect(teste).toMatchObject({
            rolados: [7, 15, 2], criterio: MAIOR, dado: 15, critico: false, total: 19,
        });
    });

    it("segue o exemplo do livro: com −2 dados, rola 4 e fica com o pior", () => {
        const teste = criarRolador(9, 4, 18, 20).rolarTeste({ dados: -2, valorFixo: 1 });

        expect(teste).toMatchObject({ criterio: PIOR, dado: 4, critico: false, total: 5 });
    });

    it("no pior dado, só é crítico se os dois derem 20", () => {
        const teste = { dados: 0, valorFixo: 0 };

        expect(criarRolador(20, 20).rolarTeste(teste)).toMatchObject({ critico: true, total: 22 });
        expect(criarRolador(20, 19).rolarTeste(teste)).toMatchObject({ critico: false, total: 19 });
    });
});

describe("RoladorDados: habilidades que mexem no teste", () => {
    it("Segunda Chance rola mais um dado", () => {
        const teste = criarRolador(3, 8).rolarTeste({ dados: 2, valorFixo: 0 });

        expect(criarRolador(14).usarSegundaChance(teste))
            .toMatchObject({ rolados: [3, 8, 14], total: 14 });
    });

    it("Segunda Chance descarta só um dado quando vale o pior", () => {
        const teste = criarRolador(9, 2, 2).rolarTeste({ dados: -1, valorFixo: 0 });

        expect(criarRolador().usarSegundaChance(teste))
            .toMatchObject({ rolados: [9, 2], total: 2 });
    });

    it("Mimado troca um dado, e o novo vale mesmo se for pior", () => {
        const teste = criarRolador(3, 18).rolarTeste({ dados: 2, valorFixo: 0 });

        expect(criarRolador(5).rerolarDadoTeste(teste, 1))
            .toMatchObject({ rolados: [3, 5], total: 5 });
    });

    it("Memória Perfeita usa o valor guardado, e um 20 é crítico", () => {
        expect(criarRolador().usarDadoGuardado({ dados: -1, valorFixo: 3 }, 20))
            .toMatchObject({ rolados: [20], dados: -1, critico: true, total: 25 });
    });
});

describe("RoladorDados: dano e cura — livro, Crítico", () => {
    it("segue o exemplo do livro: 1D10 + 3D6 + 18 no crítico dá 46", () => {
        const formula = {
            dados: [{ quantidade: 1, faces: 10 }, { quantidade: 3, faces: 6 }], fixo: 18,
        };

        expect(criarRolador().rolarFormula({ formula, maximizar: true }))
            .toMatchObject({ total: 46, maximizada: true });
    });

    it("troca um dado e refaz o total", () => {
        const formula = { dados: [{ quantidade: 2, faces: 8 }], fixo: 5 };
        const rolada = criarRolador(3, 1).rolarFormula({ formula });

        expect(rolada.total).toBe(9);
        expect(criarRolador(6).rerolarDadoFormula(rolada, 1)).toEqual({
            dados: [{ faces: 8, valor: 3 }, { faces: 8, valor: 6, rerolado: true }],
            fixo: 5, total: 14,
        });
    });

    it("junta duas rolagens e não fica abaixo de 0", () => {
        const rolador = criarRolador(2, 4);
        const arma = rolador.rolarFormula({
            formula: { dados: [{ quantidade: 1, faces: 8 }], fixo: 3 },
        });
        const furtivo = rolador.rolarFormula({
            formula: { dados: [{ quantidade: 1, faces: 6 }], fixo: 0 },
        });

        expect(rolador.juntarRoladas(arma, furtivo).total).toBe(9);
        expect(rolador.rolarFormula({ formula: { dados: [], fixo: -2 } }).total).toBe(0);
    });
});

describe("RoladorDados: expressão", () => {
    it("segue os passos e guarda o que saiu de cada um", () => {
        expect(rolar("2d6 + FOR*2", [3, 4])).toEqual({
            passos: [
                { valor: 7, rolados: [3, 4], validos: [3, 4] },
                { valor: 5 },
                { valor: 10 },
                { valor: 17 },
            ],
            partes: [{ valor: 17 }],
            total: 17,
        });
    });

    it("rola tantos dados quanto o atributo e soma todos", () => {
        expect(rolar("LUTd20", [1, 2, 3, 4]).total).toBe(10);
    });

    it("entre chaves, converte o atributo e rola um teste", () => {
        const { passos, total } = rolar("{LUT+1}d20 + NIV", [5, 16, 2, 9]);

        expect(passos[3]).toEqual({
            valor: 16, rolados: [5, 16, 2, 9], validos: [16], critico: false,
        });
        expect(total).toBe(23);
    });

    it("fica com o pior dado quando o teste tem 0 dados ou menos", () => {
        expect(rolar("{VIG}d20", [12, 8]).total).toBe(8);
        expect(rolar("{VON}d20", [12, 8, 15]).total).toBe(8);
    });

    it("usa a margem da expressão, e o crítico soma 2", () => {
        expect(rolar("{PON}d20cm2 + NIV", [19]).total).toBe(28);
        expect(rolar("{PON}d20 + NIV", [19]).total).toBe(26);
    });

    it("não rola nada quando a quantidade é 0 ou negativa", () => {
        expect(rolar("VIGd6 + 2").total).toBe(2);
        expect(rolar("VONd6 + 2").total).toBe(2);
    });

    it("fica com os maiores ou com os menores dados", () => {
        expect(rolar("4d6kh3", [1, 5, 3, 6]).passos[0]).toMatchObject({ valor: 14, validos: [6, 5, 3] });
        expect(rolar("2d20kl1", [17, 4]).total).toBe(4);
    });

    it("rola mais um para cada dado no máximo, inclusive os novos", () => {
        expect(rolar("2d6!", [6, 2, 6, 3]).passos[0]).toMatchObject({
            valor: 17, rolados: [6, 2, 6, 3],
        });
    });

    it("para de explodir no limite de dados", () => {
        const sempreMaximo = new RoladorDados((faces) => faces);
        const expressao = new LeitorExpressao("1d6!");
        const [rolada] = sempreMaximo.rolarExpressao({ expressao, atributos: ATRIBUTOS, nivel: 0 });

        expect(rolada.passos[0].rolados).toHaveLength(DADOS_MAXIMOS);
    });

    it("no crítico, põe os dados no máximo sem rolar nem explodir", () => {
        expect(rolar("2d8! + FOR [Corte]", [], true).total).toBe(21);
    });

    it("separa o dano de cada tipo", () => {
        expect(rolar("1d8 + FOR [Corte] + 1d6 [Fogo]", [2, 4])).toMatchObject({
            partes: [
                { valor: 7, tipo: TipoDanoEnum.FISICO, subtipo: SubtipoDanoEnum.CORTE },
                { valor: 4, tipo: TipoDanoEnum.QUIMICO, subtipo: SubtipoDanoEnum.FOGO },
            ],
            total: 11,
        });
    });

    it("arredonda para baixo também o negativo — livro, Cálculos", () => {
        expect(rolar("VON/2").total).toBe(-1);
    });

    it("rola de novo a cada repetição", () => {
        const expressao = new LeitorExpressao("(1d6+2)#3");
        const roladas = criarRolador(1, 6, 3)
            .rolarExpressao({ expressao, atributos: ATRIBUTOS, nivel: 0 });

        expect(roladas.map(({ total }) => total)).toEqual([3, 8, 5]);
    });

    it.each([
        ["101d6", "Dá para rolar até 100 dados de uma vez."],
        ["{100+1}d20", "Dá para rolar até 100 dados de uma vez."],
        ["{0-99}d20", "Dá para rolar até 100 dados de uma vez."],
        ["FOR/VIG", "Não dá para dividir por 0."],
    ])("recusa %s", (texto, erro) => {
        expect(() => rolar(texto)).toThrow(erro);
    });
});
