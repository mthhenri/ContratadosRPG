import { describe, expect, it } from "vitest";

import { somarParcelas } from "../comum";
import {
    ArquetipoEnum, AtributoEnum, ClasseEnum, CondicaoEnum, GrauLesaoEnum, HabilidadeEnum,
    NumeroAgenteEnum, TipoDanoEnum,
} from "../enums";
import { criarAtributos } from "../_livro/atributos";
import { FICHAS_DE_PROVA } from "../_livro/fichas-de-prova";
import { calcularAgente } from "./agente";
import type { AgenteCalcularDto } from "./ficha.dtos";
import { listarNumeros, nomearNumero, obterContaNumero } from "./numeros";
import { NUMEROS_AJUSTAVEIS } from "./numeros.dados";

const N = NumeroAgenteEnum;
const { VIGOR, DESTREZA, FORCA } = AtributoEnum;
const agente: AgenteCalcularDto = {
    classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO, nivel: 7,
    atributos: criarAtributos({ VIGOR: 4, DESTREZA: 3, FORCA: 2 }),
    habilidades: [], vidaAtual: 999, energiaAtual: 999,
};

describe("números da ficha", () => {
    it.each(FICHAS_DE_PROVA)("$id: a soma das partes é o total de todo número", ({ agente: ficha }) => {
        const calculado = calcularAgente(ficha);
        for (const alvo of listarNumeros()) {
            const conta = obterContaNumero(calculado, alvo)!;
            expect(conta.total, nomearNumero(alvo)).toBe(somarParcelas(conta.parcelas));
        }
    });

    it("todo número tem conta e nome próprios", () => {
        const calculado = calcularAgente(agente);
        const nomes = listarNumeros().map(nomearNumero);
        expect(nomes).toHaveLength(17 - 1 + 4 * 10 + 5);
        expect(new Set(nomes).size).toBe(nomes.length);
        expect(listarNumeros().every((alvo) => obterContaNumero(calculado, alvo))).toBe(true);
        expect(nomearNumero({ numero: N.DT_ATRIBUTO, atributo: FORCA })).toBe("DT de Força");
        expect(nomearNumero({ numero: N.RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.MENTAL }))
            .toBe("Resistência Mental");
        expect(nomearNumero({ numero: N.RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.QUIMICO }))
            .toBe("Resistência a Químico");
    });

    it("o ajuste cai no número certo, em todos os que aceitam", () => {
        const regra = calcularAgente(agente);
        for (const alvo of listarNumeros()) {
            if (!NUMEROS_AJUSTAVEIS.includes(alvo.numero)) continue;
            const ajustado = calcularAgente({ ...agente, ajustes: [{ ...alvo, diferenca: 2 }] });
            const { total, parcelas } = obterContaNumero(ajustado, alvo)!;
            expect(total, nomearNumero(alvo)).toBe(obterContaNumero(regra, alvo)!.total + 2);
            expect(parcelas.at(-1)).toEqual({ origem: "Ajuste", valor: 2 });
        }
    });

    it("ajustar um atributo dá o mesmo que ter os pontos", () => {
        const ajustes = [VIGOR, DESTREZA, FORCA].map((atributo) =>
            ({ numero: N.ATRIBUTO, atributo, diferenca: 2 }));
        const ajustado = calcularAgente({ ...agente, ajustes });
        const pontos = calcularAgente({
            ...agente, atributos: criarAtributos({ VIGOR: 6, DESTREZA: 5, FORCA: 4 }),
        });
        expect({ ...ajustado, contasAtributos: null }).toEqual({ ...pontos, contasAtributos: null });
    });

    it("o atributo soma pontos, Mortal e ajuste, e cada um aparece na conta", () => {
        const { contasAtributos } = calcularAgente({
            ...agente,
            lesoes: [{ id: "a", atributo: VIGOR, grau: GrauLesaoEnum.MORTAL }],
            ajustes: [{ numero: N.ATRIBUTO, atributo: VIGOR, diferenca: 1 }],
        });
        expect(contasAtributos.VIGOR).toEqual({
            total: 3, parcelas: [
                { origem: "Pontos", valor: 4 }, { origem: "Lesão Mortal", valor: -2 },
                { origem: "Ajuste", valor: 1 },
            ],
        });
    });

    it("o ajuste da Defesa chega às reações com nome próprio, ao lado do delas", () => {
        const { reacoes } = calcularAgente({
            ...agente, habilidades: [HabilidadeEnum.ANOMALIA], condicoes: [CondicaoEnum.EXPOSTO],
            ajustes: [
                { numero: N.DEFESA, diferenca: 3 }, { numero: N.ESQUIVAR, diferenca: -1 },
            ],
        });
        const ajustes = (parcelas: typeof reacoes.ESQUIVAR.parcelas) =>
            parcelas.filter(({ origem }) => origem.startsWith("Ajuste"));
        expect(ajustes(reacoes.ESQUIVAR.parcelas)).toEqual([
            { origem: "Ajuste na Defesa", valor: 3 }, { origem: "Ajuste", valor: -1 },
        ]);
        expect(ajustes(reacoes.BLOQUEAR.parcelas)).toEqual([{ origem: "Ajuste na Defesa", valor: 3 }]);
    });
});
