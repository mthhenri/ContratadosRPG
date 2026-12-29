import { describe, expect, it } from "vitest";

import { NOME_ATRIBUTO, repetirAtributo } from "../atributos";
import { BaseAgente } from "../comum";
import { AmplificadorEnum, CondicaoEnum } from "../enums";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import {
    calcularLimiteInstalados, deveRepetirCondicao, obterCondicaoRepeticao, validarAmplificadores,
} from "./amplificadores";
import {
    AMPLIFICADORES, PRECO_AMPLIFICADOR, VENDA_AMPLIFICADOR,
} from "./amplificadores.dados";

describe("amplificadores — livro, Amplificadores", () => {
    it("são os treze do livro, com os atributos que refazem", () => {
        const [tabela] = lerTabelas(lerSecao("Lista de Amplificadores"));
        const doMotor = Object.values(AMPLIFICADORES);
        expect(doMotor.map(({ nome }) => nome)).toEqual(tabela.slice(1).map(([nome]) => nome));
        doMotor.forEach(({ refaz }, indice) => {
            const texto = tabela[indice + 1][1];
            expect(texto.startsWith("Refaça")).toBe(Boolean(refaz));
            if (!refaz) return;
            const [primeiro, segundo] = refaz.map((atributo) => NOME_ATRIBUTO[atributo]);
            expect(texto).toContain(`${primeiro} ou ${segundo}`);
        });
    });

    it("custam o do livro", () => {
        const texto = lerTexto("Amplificadores");
        expect(texto).toContain(`custa D$ ${PRECO_AMPLIFICADOR.toLocaleString("pt-BR")}`);
        expect(texto).toContain(`removido por D$ ${VENDA_AMPLIFICADOR.toLocaleString("pt-BR")}`);
    });

    it.each([[-3, 0], [-1, 0], [0, 1], [1, 1], [2, 2], [6, 4]])(
        "Vontade %i dá limite %i", (vontade, limite) => {
            const agente = new BaseAgente(0, repetirAtributo(vontade));
            expect(calcularLimiteInstalados(agente).total).toBe(limite);
        },
    );

    it("acusa repetido e passar do limite, sem contar o desligado", () => {
        const { VIDA, DEFESA } = AmplificadorEnum;
        const dois = [{ amplificador: VIDA }, { amplificador: DEFESA }];
        expect(validarAmplificadores(dois, 2)).toEqual([]);
        expect(validarAmplificadores(dois, 1)).toHaveLength(1);
        expect(validarAmplificadores([dois[0], { ...dois[1], desligado: true }], 1)).toEqual([]);
        expect(validarAmplificadores([dois[0], dois[0]], 2)).toHaveLength(1);
    });

    it("repetir na cena rola a tabela", () => {
        expect([1, 2, 3, 4, 5, 6].map(obterCondicaoRepeticao)).toEqual([
            CondicaoEnum.INCONSCIENTE, CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO,
            CondicaoEnum.CANSADO, CondicaoEnum.ABALADO, null,
        ]);
        expect(() => obterCondicaoRepeticao(7)).toThrow(RangeError);
        expect(deveRepetirCondicao(CondicaoEnum.LENTO, [CondicaoEnum.LENTO])).toBe(true);
        expect(deveRepetirCondicao(CondicaoEnum.LENTO, [CondicaoEnum.CANSADO])).toBe(false);
        expect(deveRepetirCondicao(null, [CondicaoEnum.LENTO])).toBe(false);
    });
});
