import { describe, expect, it } from "vitest";

import { lerTexto } from "../_livro/livro";
import { CategoriaItemEnum, ItemEnum } from "../enums";
import { CalculadorPreco } from "./calculador-preco";
import type { Modificacoes } from "./item-agente";
import { PRECO_MODIFICACAO } from "./modificacoes.dados";

/** O que muda no preço quando as modificações do item passam de umas para outras. */
function trocar(item: ItemEnum, antes: Modificacoes, depois: Modificacoes) {
    return new CalculadorPreco({ item, modificacoes: antes }).calcularTroca(depois);
}

describe("preço — livro, Custo, Peso e Aplicação em Campo", () => {
    it("cobra por categoria o que o livro diz", () => {
        const texto = lerTexto("Custo, Peso e Aplicação em Campo");
        const { ARMA_DE_FOGO, ARMAZENAMENTO, EXPLOSIVO, MUNICAO } = CategoriaItemEnum;

        expect(texto).toContain(`D$ ${PRECO_MODIFICACAO[ARMA_DE_FOGO]} em armas, Exóticos`);
        expect(texto).toContain(`D$ ${PRECO_MODIFICACAO[ARMAZENAMENTO]} em Armazenamento`);
        expect(texto).toContain(`D$ ${PRECO_MODIFICACAO[EXPLOSIVO]} em Explosivos`);
        expect(texto).toContain(`D$ ${PRECO_MODIFICACAO[MUNICAO]} em Munições`);
    });

    it("abre a conta: o item, o Akimbo e cada modificação", () => {
        const preco = new CalculadorPreco({
            item: ItemEnum.PISTOLA, modificacoes: { AKIMBO: 1, POTENCIA: 2, CALIBRE: 2 },
        }).calcularPreco();

        // Potência: os 2 empilhamentos da compra são pagos uma vez só.
        expect(preco).toEqual({
            total: 500 + 500 + 750 + 1500,
            parcelas: [
                { origem: "Pistola", valor: 500 },
                { origem: "Akimbo", valor: 500 },
                { origem: "Potência", valor: 750 },
                { origem: "Calibre", valor: 1500 },
            ],
        });
    });
});

describe("troca — livro, Custo, Peso e Aplicação em Campo", () => {
    it("cobra a modificação Pesada também na arma Pesada, que tem o mesmo nome", () => {
        expect(trocar(ItemEnum.ARMA_PESADA, {}, { PESADA: 2 })).toEqual({
            custo: { total: 500, parcelas: [{ origem: "Pesada", valor: 500 }] },
            retirado: 0,
        });
        expect(trocar(ItemEnum.ARMA_PESADA, { PESADA: 3 }, {}).retirado).toBe(1000);
    });

    it("o que sai não paga o que entra", () => {
        const { custo, retirado } = trocar(ItemEnum.PISTOLA, { CALIBRE: 1 }, { MIRA_LASER: 2 });

        expect(custo.total).toBe(1000);
        expect(retirado).toBe(500);
    });
});
