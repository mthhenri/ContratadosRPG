import { describe, expect, it } from "vitest";

import { HabilidadeEnum } from "../enums";
import { calcularPesoItem, calcularPrecoItem, contarVagas, ITENS } from "../equipamento";
import { FICHAS_DE_PROVA } from "../_livro/fichas-de-prova";
import { montarResultados } from "../_livro/resultados";

const TOTAL_DE_RESULTADOS = 1406;

describe("fichas de prova — m12-02", () => {
    it("são 24, com 1.406 resultados", () => {
        expect(FICHAS_DE_PROVA).toHaveLength(24);
        const total = FICHAS_DE_PROVA.reduce((soma, { esperado }) => soma + esperado.length, 0);
        expect(total).toBe(TOTAL_DE_RESULTADOS);
    });

    /** Compara a ficha inteira: resultado a mais ou a menos de um dos lados também é erro. */
    it.each(FICHAS_DE_PROVA)("$id: $prova", (ficha) => {
        const esperado = Object.fromEntries(ficha.esperado.map(({ grupo, numero, resultado }) =>
            [`${grupo} | ${numero}`, resultado]));
        expect(Object.keys(esperado)).toHaveLength(ficha.esperado.length);
        expect(Object.fromEntries(montarResultados(ficha))).toEqual(esperado);
    });

    it.each(FICHAS_DE_PROVA)("$id: vagas, preço e peso de cada item", ({ agente, itens }) => {
        const paiol = agente.habilidades.includes(HabilidadeEnum.PAIOL);
        const doAgente = agente.itens ?? [];
        expect(doAgente.map((item) => ({
            nome: ITENS[item.item].nome,
            quantidade: item.quantidade,
            vagas: contarVagas(item.modificacoes),
            custo: calcularPrecoItem(item).total,
            peso: calcularPesoItem({ item, itens: doAgente, paiol }).total,
        }))).toEqual(itens);
    });
});
