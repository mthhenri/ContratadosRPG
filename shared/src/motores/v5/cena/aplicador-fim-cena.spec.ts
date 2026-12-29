import { describe, expect, it } from "vitest";

import { CondicaoEnum, ItemEnum, ModificacaoEnum } from "../enums";
import type {
    AgenteEstadoDto as Estado, AgenteItemDto as Item, MudancaDto as Mudanca,
} from "../gravacao/gravacao.dtos";
import { criarFichaVazia } from "../preparador";
import { AplicadorFimCena } from "./aplicador-fim-cena";

const VAZIA = criarFichaVazia("Agente");

function encerrar(estado: Partial<Estado>, itens: readonly Item[] = []): readonly Mudanca[] {
    return new AplicadorFimCena({
        escolhas: { ...VAZIA.escolhas, itens }, estado: { ...VAZIA.estado, ...estado },
    }).listarMudancas();
}

function criarItem(item: ItemEnum, parcial: Partial<Item>): Item {
    return { id: "i", item, quantidade: 1, emUso: true, modificacoes: {}, ...parcial };
}

describe("AplicadorFimCena — livro, Cálculos (Duração)", () => {
    it("quando nada muda, a lista vem vazia", () => {
        expect(encerrar({})).toEqual([]);
    });

    it("o dano que a Anestesia segurava entra antes de a Vida extra sumir", () => {
        const itensAtivos = [{ id: "a", item: ItemEnum.ANESTESIA, dano: 12 }];

        expect(encerrar({ vidaExtra: 5, itensAtivos })).toEqual([
            { tipo: "SOMAR", parte: "estado.vidaExtra", diferenca: -5 },
            { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -7 },
            { tipo: "DEFINIR", parte: "estado.vidaExtra", valor: 0 },
            { tipo: "TIRAR", parte: "estado.itensAtivos", id: "a" },
        ]);
    });

    it("a DT de Morrendo só volta ao começo para quem já saiu dele", () => {
        const condicoes = [{ id: "m", condicao: CondicaoEnum.MORRENDO as const }];

        expect(encerrar({ dtMorrendo: 15 })).toHaveLength(1);
        expect(encerrar({ dtMorrendo: 15, condicoes })).toEqual([]);
    });

    it("o cansaço da Carga Vital vai até o fim da cena seguinte", () => {
        const parte = "estado.posCargaVital";
        const itensAtivos = [{ id: "a", item: ItemEnum.CARGA_VITAL, turnos: 2 }];

        expect(encerrar({ itensAtivos }))
            .toContainEqual({ tipo: "DEFINIR", parte, valor: true });
        expect(encerrar({ posCargaVital: true, cargaVitalNestaCena: true }))
            .toEqual([{ tipo: "DEFINIR", parte: "estado.cargaVitalNestaCena", valor: false }]);
        expect(encerrar({ posCargaVital: true }))
            .toEqual([{ tipo: "DEFINIR", parte, valor: false }]);
    });

    it("a sobrecarga desativa a modificação da arma, e a do Explosivo só acaba", () => {
        const sobrecarregada = ModificacaoEnum.LETAL;

        expect(encerrar({}, [criarItem(ItemEnum.PISTOLA, { sobrecarregada })])).toMatchObject([
            { campos: { sobrecarregada: null, desativada: sobrecarregada } },
        ]);
        expect(encerrar({}, [criarItem(ItemEnum.MOLOTOV, { sobrecarregada })]))
            .toEqual([{
                tipo: "ALTERAR", parte: "escolhas.itens", id: "i",
                campos: { sobrecarregada: null },
            }]);
    });

    it("a modificação improvisada sai, e as empilhadas antes dela ficam", () => {
        const modificacao = ModificacaoEnum.LETAL;
        const pistola = criarItem(ItemEnum.PISTOLA, {
            modificacoes: { [modificacao]: 2 }, improvisada: { modificacao, empilhamentos: 1 },
        });

        expect(encerrar({}, [pistola])).toMatchObject([
            { campos: { improvisada: null, modificacoes: { [modificacao]: 1 } } },
        ]);
    });
});
