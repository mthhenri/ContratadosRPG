import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerTexto } from "../_livro/livro";
import { BaseAgente } from "../comum";
import { ItemEnum, NumeroAgenteEnum } from "../enums";
import { CalculadorInventario, estaSobrecarregado } from "./calculador-inventario";

const VAZIO = new CalculadorInventario({ itens: [] });

/** Um agente com esta Força. */
function criarAgente(forca: number, bonus: BaseAgente["modificadores"]["bonus"] = []): BaseAgente {
    return new BaseAgente(0, criarAtributos({ FORCA: forca }), { bonus });
}

describe("inventário máximo — livro, Inventário", () => {
    it("é Força × 5, com 3 na Força 0 e nada na negativa", () => {
        const texto = lerTexto("Inventário");

        expect(texto).toContain("Inventário Máximo = Força × 5");
        expect(texto).toContain("Com Força 0, você tem apenas 3 de inventário");

        const totais = [4, 1, 0, -2].map((forca) => VAZIO.calcularMaximo(criarAgente(forca)).total);

        expect(totais).toEqual([20, 5, 3, 0]);
    });

    it("soma a mochila com o nome dela", () => {
        const mochila = {
            numero: NumeroAgenteEnum.INVENTARIO, origem: "Mochila Pequena", valor: 3,
        } as const;

        expect(VAZIO.calcularMaximo(criarAgente(2, [mochila]))).toEqual({
            total: 13,
            parcelas: [
                { origem: "Força", valor: 10 },
                { origem: "Mochila Pequena", valor: 3 },
            ],
        });
    });

    it("lotado não é Sobrecarregado; 0,1 a mais já é", () => {
        expect(estaSobrecarregado(20, 20)).toBe(false);
        expect(estaSobrecarregado(20.1, 20)).toBe(true);
    });
});

describe("peso — livro, Custo, Peso e Aplicação em Campo e Akimbo", () => {
    it("abre a conta: o item, o par e cada modificação", () => {
        const par = criarItem(ItemEnum.PISTOLA, { modificacoes: { AKIMBO: 1, CALIBRE: 2 } });

        expect(VAZIO.calcularPeso(par)).toEqual({
            total: 2.4,
            parcelas: [
                { origem: "Pistola", valor: 1 },
                { origem: "Akimbo", valor: 1 },
                { origem: "Calibre", valor: 0.4 },
            ],
        });
    });

    it("o carregado soma os itens e 1 por Fragmento solto, sem a mochila vestida", () => {
        const itens = [
            criarItem(ItemEnum.MOCHILA_CARGUEIRA), criarItem(ItemEnum.PISTOLA, { quantidade: 2 }),
        ];

        expect(new CalculadorInventario({ itens, fragmentosSoltos: 3 }).calcularPesoCarregado())
            .toBe(2 + 3);
    });
});
