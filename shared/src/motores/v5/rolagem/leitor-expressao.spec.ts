import { describe, expect, it } from "vitest";
import { AtributoEnum, SubtipoDanoEnum, TipoDanoEnum } from "../enums";
import { LeitorExpressao } from "./leitor-expressao";

/** O texto de cada passo, na ordem. */
function listarTextos(expressao: string): string[] {
    return new LeitorExpressao(expressao).passos.map((passo) => passo.texto);
}

/** O tipo de dano de cada parte. */
function listarTipos(expressao: string): unknown[] {
    return new LeitorExpressao(expressao).partes.map(({ tipo, subtipo }) => [tipo, subtipo]);
}

describe("LeitorExpressao: contas e dados", () => {
    it("resolve a multiplicação antes da soma", () => {
        expect(listarTextos("2d6 + FOR*2")).toEqual([
            "Rolar 2D6",
            "Pegar Força na ficha",
            "Multiplicar o passo 2 por 2",
            "Somar o passo 1 com o passo 3",
        ]);
    });

    it("resolve primeiro o que está entre parênteses", () => {
        expect(listarTextos("(FOR+2)*3")).toEqual([
            "Pegar Força na ficha",
            "Somar o passo 1 com 2",
            "Multiplicar o passo 2 por 3",
        ]);
    });

    it("diz de onde vem cada valor", () => {
        const { passos, partes, repeticoes } = new LeitorExpressao("DESd6 - 1");

        expect(passos).toEqual([
            {
                acao: "consultar", usa: [], texto: "Pegar Destreza na ficha",
                fonte: AtributoEnum.DESTREZA,
            },
            { acao: "rolar", usa: [{ passo: 1 }], texto: "Rolar tantos D6 quanto o passo 1", faces: 6 },
            {
                acao: "subtrair", usa: [{ passo: 2 }, { numero: 1 }],
                texto: "Começar com o passo 2 e tirar 1",
            },
        ]);
        expect(partes).toEqual([{ valor: { passo: 3 } }]);
        expect(repeticoes).toBe(1);
    });

    it("soma os D20 quando o atributo está fora das chaves", () => {
        const [, rolagem] = new LeitorExpressao("LUTd20").passos;

        expect(rolagem).toMatchObject({ acao: "rolar", faces: 20 });
        expect(rolagem).not.toHaveProperty("manter");
    });

    it("lê uma quantidade de dados que sai de outro dado", () => {
        expect(listarTextos("(1d4)d6")).toEqual(["Rolar 1D4", "Rolar tantos D6 quanto o passo 1"]);
    });

    it("lê os dados que ficam", () => {
        expect(listarTextos("4d6kh3")).toEqual(["Rolar 4D6, valendo os 3 maiores"]);
        expect(listarTextos("2d20kl1")).toEqual(["Rolar 2D20, valendo o menor"]);
    });

    it("lê o dado que explode", () => {
        const [rolagem] = new LeitorExpressao("2d6!").passos;

        expect(rolagem).toMatchObject({ explode: true, texto: "Rolar 2D6, rolando mais um a cada 6" });
    });

    it("lê uma expressão que é só um número", () => {
        const { passos, partes } = new LeitorExpressao("7");

        expect(passos).toEqual([]);
        expect(partes).toEqual([{ valor: { numero: 7 } }]);
    });

    it("lê a repetição da expressão inteira", () => {
        const { passos, repeticoes } = new LeitorExpressao("(1d6+2)#3");

        expect(repeticoes).toBe(3);
        expect(passos).toHaveLength(2);
    });
});

// Livro: "Testes" e "Crítico".
describe("LeitorExpressao: teste", () => {
    it("converte o atributo em dados e soma os dados a mais", () => {
        expect(listarTextos("{LUT+1}d20 + NIV")).toEqual([
            "Pegar Luta na ficha",
            "Converter o passo 1 em dados de teste",
            "Somar o passo 2 com 1",
            "Rolar um teste com tantos dados quanto o passo 3",
            "Pegar Nível na ficha",
            "Somar o passo 4 com o passo 5",
        ]);
    });

    it("usa a margem natural do livro quando nenhuma foi escrita", () => {
        expect(new LeitorExpressao("{LUT}d20").passos[2]).toMatchObject({ acao: "testar", margem: 1 });
    });

    it("lê uma margem de crítico maior", () => {
        expect(new LeitorExpressao("{3}d20cm2").passos).toEqual([{
            acao: "testar", usa: [{ numero: 3 }], margem: 2,
            texto: "Rolar um teste com 3 dados, com crítico de 19 para cima",
        }]);
    });

    it("não converte o atributo que está fora das chaves", () => {
        const acoes = new LeitorExpressao("{LUT}d20 + LUT").passos.map(({ acao }) => acao);

        expect(acoes).toEqual(["consultar", "converter", "testar", "consultar", "somar"]);
    });
});

// Livro: "Dano", na notação Tipo[Subtipo].
describe("LeitorExpressao: tipo de dano", () => {
    const { FISICO, QUIMICO, EXPLOSAO } = TipoDanoEnum;
    const { CORTE, FOGO } = SubtipoDanoEnum;

    it("lê as escritas do livro", () => {
        expect(listarTipos("2D8 + FOR [Físico]")).toEqual([[FISICO, undefined]]);
        expect(listarTipos("2D8 + FOR Físico[Corte]")).toEqual([[FISICO, CORTE]]);
        expect(listarTipos("3D10 Químico[Fogo]")).toEqual([[QUIMICO, FOGO]]);
        expect(listarTipos("4D12 [Explosão]")).toEqual([[EXPLOSAO, undefined]]);
    });

    it("acha o tipo pelo subtipo, mesmo sem acento", () => {
        expect(listarTipos("3d10 [fogo]")).toEqual([[QUIMICO, FOGO]]);
        expect(listarTipos("3d10 [quimico]")).toEqual([[QUIMICO, undefined]]);
    });

    it("separa as partes de um golpe com dois tipos", () => {
        const { partes } = new LeitorExpressao("2d8 + FOR [Corte] + 1d6 [Fogo]");

        expect(partes).toEqual([
            { valor: { passo: 3 }, tipo: FISICO, subtipo: CORTE },
            { valor: { passo: 4 }, tipo: QUIMICO, subtipo: FOGO },
        ]);
    });

    it("deixa sem tipo o que vem depois do último colchete", () => {
        expect(listarTipos("2d8 [Corte] + 3")).toEqual([[FISICO, CORTE], [undefined, undefined]]);
    });

    it("sabe o tipo de todos os subtipos", () => {
        const { ACIDO, ELETRICO, FRIO, IMPACTO, PERFURACAO, TOXICO } = SubtipoDanoEnum;

        for (const subtipo of [CORTE, IMPACTO, PERFURACAO]) {
            expect(listarTipos(`1d6 [${subtipo}]`)).toEqual([[FISICO, subtipo]]);
        }

        for (const subtipo of [FOGO, FRIO, ELETRICO, ACIDO, TOXICO]) {
            expect(listarTipos(`1d6 [${subtipo}]`)).toEqual([[QUIMICO, subtipo]]);
        }
    });
});

describe("LeitorExpressao: escrita", () => {
    it("aceita os sinais do livro", () => {
        expect(listarTextos("8D12 + Medicina × 3 − LUT ÷ 2"))
            .toEqual(listarTextos("8d12+MED*3-LUT/2"));
    });

    it("aceita a sigla, o nome inteiro e qualquer caixa", () => {
        for (const escrito of ["FORd6", "forçad6", "Força d6"]) {
            expect(new LeitorExpressao(escrito).passos[0].fonte).toBe(AtributoEnum.FORCA);
        }
    });

    it.each([
        ["", "A expressão está vazia."],
        ["2d6 +", "A conta parou no meio."],
        ["2d6 + XYZ", "Não entendi \"XYZ\"."],
        ["2d6 7", "Não entendi \"7\"."],
        ["(2d6 + 1", "Falta fechar um parêntese."],
        ["2d6 [Fogo", "Falta fechar um colchete."],
        ["2d6 [Gelo]", "Não conheço o tipo de dano \"Gelo\"."],
        ["2d6 Explosão[Fogo]", "\"Fogo\" não é um subtipo desse dano."],
        ["{LUT d20", "Falta fechar uma chave."],
        ["{LUT}d6", "Depois das chaves vem d20, como em {LUT}d20."],
        ["{LUT}", "Depois das chaves vem d20, como em {LUT}d20."],
        ["{ {LUT}d20 }d20", "Um teste não cabe dentro de outro."],
        ["2d20cm2", "A margem de crítico é só do teste, como em {LUT}d20cm2."],
        ["{LUT}d20cm0", "A margem de crítico pede um número de 1 para cima."],
        ["2d0", "O dado pede um número de 1 para cima."],
        ["2d6kh0", "O kh pede um número de 1 para cima."],
        ["2d6kh", "Falta um número na expressão."],
        ["3d1!", "Um D1 explodiria para sempre."],
        ["FOR/0", "Não dá para dividir por 0."],
        ["1d6#3", "A repetição vale para a expressão inteira, como em (1d6+2)#3."],
        ["(1d6)#21", "A repetição vai de 1 a 20."],
        ["(1d6)#", "A repetição vai de 1 a 20."],
        ["1+".repeat(101), "A expressão passa de 200 letras."],
    ])("explica o que está errado em %j", (expressao, erro) => {
        expect(() => new LeitorExpressao(expressao)).toThrow(erro);
    });
});
