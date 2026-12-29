import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { lerLivro, limparTexto } from "../_livro/livro";
import { BaseAgente, escreverFormula } from "../comum";
import { AtributoEnum, HabilidadeEnum, NumeroAgenteEnum } from "../enums";
import { CalculadorHabilidade } from "./calculador-habilidade";
import { HABILIDADES } from "./habilidades.dados";
import { ATRIBUTO_DT } from "./numeros.dados";

const H = HabilidadeEnum;

/** A linha do livro que descreve a habilidade. */
function lerDescricao(habilidade: HabilidadeEnum): string {
    const { nome } = HABILIDADES[habilidade];
    const linha = lerLivro().find((texto) => limparTexto(texto).startsWith(`◆ ${nome} `));

    return limparTexto(linha ?? "");
}

/** Um agente de Nível 7, com um valor diferente em cada atributo que as habilidades usam. */
function criarCalculador(modificadores = {}): CalculadorHabilidade {
    const atributos = criarAtributos({
        FORCA: 5, VIGOR: 4, DESTREZA: 3, INTELECTO: 6, PONTARIA: 2, SOCIAL: 7, VONTADE: 8,
    });

    return new CalculadorHabilidade(new BaseAgente(7, atributos, modificadores));
}

/** Os números, com o valor pronto para comparar. */
function listarValores(
    habilidade: HabilidadeEnum, atributoAtaque?: AtributoEnum,
): readonly (string | number)[] {
    return criarCalculador().listarNumeros(habilidade, atributoAtaque).map(({ valor }) =>
        ("total" in valor ? valor.total : escreverFormula(valor)));
}

describe("CalculadorHabilidade — livro, a descrição de cada habilidade", () => {
    it.each([
        [H.COURO_GROSSO, "Vigor + Nível ÷ 2", [4 + 3]],
        [H.EVASAO, "Destreza + Nível ÷ 2", [3 + 3]],
        [H.VIGILIA, "Pontaria − 1 metros", [1]],
        [H.INTERFERENCIA_CALCULADA, "Intelecto ÷ 2", [3]],
        [H.INCENTIVO, "o dobro do seu Social", [14]],
        [H.CARAPACA_EXCESSIVA, "Vigor × 5", [20]],
        [H.REGENERACAO, "Vigor D4 + Nível de Vida", ["4D4 + 7"]],
        [H.EXOESQUELETO, "igual ao seu Vigor + 2", [6]],
        [H.REPOSICIONAR, "Destreza ÷ 2 metros", [1]],
        [H.SANGUE_FRIO, "perdendo 2 + Nível de Vida", [9]],
        [H.TRANSFUSAO, "Vigor × 2 + Nível de Vida", [15, 30]],
        [H.COLAPSO, "igual ao seu Intelecto + 1", [7, 10 + 7 + 12]],
        [H.VEM_PRA_CIMA, "contra a sua DT de personagem", [10 + 10]],
    ])("%s", (habilidade, texto, valores) => {
        expect(lerDescricao(habilidade)).toContain(texto);
        expect(listarValores(habilidade)).toEqual(valores);
    });

    it("as que olham o ataque esperam o atributo dele", () => {
        expect(lerDescricao(H.GOLPE_ESMAGADOR)).toContain("triplo do atributo do ataque");

        expect(listarValores(H.GOLPE_ESMAGADOR)).toEqual([]);
        expect(listarValores(H.GOLPE_ESMAGADOR, AtributoEnum.FORCA)).toEqual([15]);
        expect(listarValores(H.RUPTURA, AtributoEnum.FORCA)).toEqual([5, 10]);
    });

    it("cada DT é a do atributo que o livro diz", () => {
        const nomes = {
            [AtributoEnum.FORCA]: "DT de Força", [AtributoEnum.INTELECTO]: "DT de Intelecto",
            [AtributoEnum.SOCIAL]: "DT de Social",
        };

        for (const [habilidade, atributo] of Object.entries(ATRIBUTO_DT)) {
            const nome = nomes[atributo as keyof typeof nomes];

            expect(lerDescricao(habilidade as HabilidadeEnum)).toContain(nome);
        }
    });

    it("a DT leva os bônus da ficha", () => {
        const { DT_ATRIBUTO } = NumeroAgenteEnum;
        const dominio = {
            origem: "Domínio", valor: 3, numero: DT_ATRIBUTO, atributo: AtributoEnum.INTELECTO,
        };

        const [dt] = criarCalculador({ bonus: [dominio] }).listarNumeros(H.PANE);

        expect(dt.valor).toMatchObject({ total: 10 + 7 + 12 + 3 });
    });

    it("três têm custo próprio, e o Fora de Ritmo não cobra das de graça", () => {
        expect(lerDescricao(H.MEMORIA_PERFEITA)).toContain("Intelecto ÷ 2 + 1 E");
        expect(lerDescricao(H.SEMPRE_PREPARADO)).toContain("sempre arredondado para cima");
        expect(lerDescricao(H.CLASSIFICACAO_DE_CAMPO)).toContain("o 2º uso custa 4 E");

        const calculador = criarCalculador();

        expect(calculador.calcularCusto(H.MEMORIA_PERFEITA, { rerolagens: 2 })).toBe(4 + 2);
        expect(calculador.calcularCusto(H.SEMPRE_PREPARADO, { pesoItem: 1.5 })).toBe(4);
        expect(calculador.calcularCusto(H.CLASSIFICACAO_DE_CAMPO, { segundoUso: true })).toBe(4);

        expect(calculador.calcularCusto(H.GUARDA, { foraDeRitmo: 1 })).toBe(3);
        expect(calculador.calcularCusto(H.INCENTIVO, { foraDeRitmo: 1 })).toBe(0);
    });
});
