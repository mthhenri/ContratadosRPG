import { describe, expect, it } from "vitest";
import { AtributoEnum, SubtipoDanoEnum, TipoDanoEnum } from "../enums";
import { EscritorExpressao } from "./escritor-expressao";
import { LeitorExpressao } from "./leitor-expressao";
import type { PecaExpressaoDto } from "./pecas.dtos";

const escritor = new EscritorExpressao();

function separar(texto: string) {
    return escritor.separarPecas(new LeitorExpressao(texto));
}

describe("EscritorExpressao: peças", () => {
    it("separa o que se soma e o que se tira", () => {
        expect(separar("2D6 + FOR - 3").pecas).toEqual([
            { forma: "DADO", sinal: 1, quantidade: 2, faces: 6 },
            { forma: "FONTE", sinal: 1, fonte: AtributoEnum.FORCA },
            { forma: "NUMERO", sinal: -1, valor: 3 },
        ]);
    });

    it("leva o tipo de dano para cada peça que veio antes dele", () => {
        const { pecas } = separar("2D8 + FOR [Corte] + 1D6");

        expect(pecas[0].dano).toEqual({ tipo: TipoDanoEnum.FISICO, subtipo: SubtipoDanoEnum.CORTE });
        expect(pecas[1].dano).toEqual(pecas[0].dano);
        expect(pecas[2].dano).toBeUndefined();
    });

    it("guarda o teste com a conta das chaves e a margem", () => {
        expect(separar("{LUT+1}d20cm2 + NIV").pecas).toEqual([
            { forma: "TESTE", sinal: 1, dados: "LUT+1", margem: 2 },
            { forma: "FONTE", sinal: 1, fonte: "NIVEL" },
        ]);
    });

    it.each([
        "2D6", "-1D4 + 2", "FORD6", "(FOR+1)D6", "(1D4)D6", "4D6kh3", "2D20kl1", "1D6!",
        "FOR*2 + VIG/2", "(FOR+VIG)*2", "2*FOR", "FOR/(1+1)", "{LUT}d20", "{LUT-1}d20cm3 + 5",
        "2D8 + FOR [Corte] + 1D6 [Fogo] + 3", "4D12 [Explosão] - 1 [Mental]", "(1D6 + 2)#3",
    ])("escreve de volta o que leu: %s", (texto) => {
        const lida = separar(texto);
        const escrita = escritor.escrever(lida);

        expect(escrita).toBe(texto);
        expect(separar(escrita)).toEqual(lida);
    });

    it("põe no fim o que não tem tipo, para o tipo não o levar", () => {
        const pecas: PecaExpressaoDto[] = [
            { forma: "NUMERO", sinal: 1, valor: 2 },
            { forma: "DADO", sinal: 1, quantidade: 1, faces: 8, dano: { tipo: TipoDanoEnum.FISICO } },
        ];

        expect(escritor.escrever({ pecas, repeticoes: 1 })).toBe("1D8 [Físico] + 2");
    });

    it("fecha em parênteses a conta com soma, para o sinal valer nela inteira", () => {
        const pecas: PecaExpressaoDto[] = [
            { forma: "NUMERO", sinal: 1, valor: 10 },
            { forma: "CONTA", sinal: -1, texto: "FOR+VIG" },
        ];

        expect(escritor.escrever({ pecas, repeticoes: 1 })).toBe("10 - (FOR+VIG)");
    });
});
