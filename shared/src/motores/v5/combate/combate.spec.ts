import { describe, expect, it } from "vitest";
import { CondicaoEnum } from "../enums";
import {
    calcularIniciativaAvulso, empatamNaIniciativa, montarCondicaoEmCombate, passarTurnoCondicoes,
    rerolarPioresIniciativa,
} from "./combate";
import { rerolarDados } from "./rerolagem";

const dados = (...valores: readonly number[]) => ({
    dados: valores.map((valor) => ({ faces: 6, valor })), fixo: 0,
    total: valores.reduce((soma, valor) => soma + valor, 0),
});

/** Fonte: docs/core/sistema-v5.0.0.md, "Combate: Iniciativa e Reações" e "Condições". */
describe("Iniciativa do avulso", () => {
    it("rola um D6 por ponto de Destreza e rerola até os Sentidos", () => {
        expect(calcularIniciativaAvulso({ destreza: 4, sentidos: 2 })).toEqual({
            formula: { dados: [{ quantidade: 4, faces: 6 }], fixo: 0 }, rerolagens: 2,
        });
        expect(calcularIniciativaAvulso({ destreza: 1, sentidos: 5 }).rerolagens).toBe(1);
    });

    it("sem Destreza, não rola nem rerola", () => {
        expect(calcularIniciativaAvulso({ destreza: -1, sentidos: 3 })).toEqual({
            formula: { dados: [{ quantidade: 0, faces: 6 }], fixo: 0 }, rerolagens: 0,
        });
    });

    it("troca só os dados escolhidos, uma vez cada, até o limite", () => {
        const rerolar = (rerolagens: number, ...escolhidos: readonly number[]) =>
            rerolarDados({ rolada: dados(3, 5, 6), escolhidos, rerolagens }, () => 1).dados
                .map(({ valor }) => valor);
        expect(rerolar(2, 1)).toEqual([3, 1, 6]);
        expect(rerolar(2, 1, 1, 2)).toEqual([3, 1, 1]);
        expect(rerolar(1, 0, 2)).toEqual([1, 5, 6]);
        expect(rerolar(2, 7)).toEqual([3, 5, 6]);
        expect(rerolar(0, 0)).toEqual([3, 5, 6]);
    });

    it("troca os piores dados primeiro, uma vez cada, e deixa os de 4 para cima", () => {
        const rolada = rerolarPioresIniciativa(dados(3, 1, 5, 2), 2, () => 6);
        expect(rolada.dados.map(({ valor }) => valor)).toEqual([3, 6, 5, 6]);
        expect(rolada.total).toBe(20);
        expect(rerolarPioresIniciativa(dados(4, 5), 2, () => 1).total).toBe(9);
        expect(rerolarPioresIniciativa(dados(1, 1), 0, () => 6).total).toBe(2);
    });
});

describe("empate", () => {
    const agente = { id: "1", destreza: 3, resultado: 11, ehJogador: true };

    it("só é da mesa quando o resultado, a Destreza e o lado são iguais", () => {
        expect(empatamNaIniciativa(agente, { ...agente, id: "2" })).toBe(true);
        expect(empatamNaIniciativa(agente, { ...agente, destreza: 2 })).toBe(false);
        expect(empatamNaIniciativa(agente, { ...agente, ehJogador: false })).toBe(false);
        expect(empatamNaIniciativa(agente, { ...agente, resultado: 10 })).toBe(false);
    });
});

describe("condições em combate", () => {
    it("mostra a da ficha com o nome do livro e o tempo", () => {
        expect(montarCondicaoEmCombate({
            condicao: CondicaoEnum.SANGRAMENTO, turnos: 3, acumulos: 2, faces: 8,
        })).toEqual({
            nome: "Sangramento", condicao: CondicaoEnum.SANGRAMENTO, rodadasRestantes: 3,
            perdeTurno: false, acumulos: 2, faces: 8,
        });
        expect(montarCondicaoEmCombate({ condicao: CondicaoEnum.CAIDO }).rodadasRestantes)
            .toBeNull();
    });

    it("no fim do turno, cada uma conta um, a última sai e a sem tempo fica", () => {
        const [ultima, dura, fica] = [1, 3, null].map((rodadasRestantes, indice) =>
            ({ nome: String(indice), rodadasRestantes }));
        const { condicoes, expiradas } = passarTurnoCondicoes([ultima, dura, fica]);
        expect(expiradas).toEqual([ultima]);
        expect(condicoes).toEqual([{ ...dura, rodadasRestantes: 2 }, fica]);
    });
});
