import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente, type ModificadoresDto as Modificadores } from "../comum";
import { NumeroAgenteEnum } from "../enums";
import { CalculadorIniciativa } from "./calculador-iniciativa";
import { estaoEmpatados, ordenarRodada, type Participante } from "./ordem-rodada";
import { rerolarDados, rerolarPiores } from "./rerolagem";

const { DADOS_INICIATIVA, VALOR_INICIATIVA } = NumeroAgenteEnum;

function criarMotor(
    destreza: number, sentidos: number, modificadores?: Modificadores,
): CalculadorIniciativa {
    const atributos = criarAtributos({ DESTREZA: destreza, SENTIDOS: sentidos });

    return new CalculadorIniciativa(new BaseAgente(1, atributos, modificadores));
}

function criarParticipante(id: string, parcial: Partial<Participante> = {}): Participante {
    return { id, destreza: 2, resultado: 10, ehJogador: false, ...parcial };
}

const TATICA = { bonus: [{ numero: DADOS_INICIATIVA, origem: "Tática", valor: 1 }] };

describe("CalculadorIniciativa — livro, Combate: Iniciativa e Reações", () => {
    it("rola a Destreza em D6 e rerola até os Sentidos", () => {
        const motor = criarMotor(4, 2);

        expect(motor.montarFormula()).toEqual({ dados: [{ quantidade: 4, faces: 6 }], fixo: 0 });
        expect(motor.contarRerolagens()).toBe(2);
    });

    it("não rerola mais dados do que rolou, nem com Sentidos negativos", () => {
        expect(criarMotor(1, 5).contarRerolagens()).toBe(1);
        expect(criarMotor(4, -2).contarRerolagens()).toBe(0);
    });

    it("os dados da Tática entram na conta e também podem ser rerolados", () => {
        const motor = criarMotor(2, 5, TATICA);

        expect(motor.calcularDados()).toEqual({
            total: 3,
            parcelas: [{ origem: "Destreza", valor: 2 }, { origem: "Tática", valor: 1 }],
        });
        expect(motor.contarRerolagens()).toBe(3);
    });

    it("com Destreza 0 ou negativa, só rola os dados de fora e age no fim", () => {
        expect(criarMotor(-1, 2, TATICA).calcularDados().total).toBe(1);
        expect([-1, 0, 1].map((destreza) => criarMotor(destreza, 1).ageNoFim()))
            .toEqual([true, true, false]);
    });

    it("o valor vem só dos bônus", () => {
        const bonus = [{ numero: VALOR_INICIATIVA, origem: "Legado", valor: 3 }];

        expect(criarMotor(4, 2).calcularValor().total).toBe(0);
        expect(criarMotor(4, 2, { bonus }).montarFormula().fixo).toBe(3);
    });
});

describe("rerolarDados — livro, Combate: Iniciativa e Reações", () => {
    const rolada = {
        dados: [1, 2, 4, 6].map((valor) => ({ faces: 6, valor })), fixo: 0, total: 13,
    };

    /** Devolve estes valores, um por vez. */
    function sortearEmOrdem(...valores: number[]): () => number {
        return () => valores.shift()!;
    }

    it("segue o exemplo do livro: 1, 2, 4 e 6 viram 18", () => {
        const pedido = { rolada, escolhidos: [0, 1], rerolagens: 2 };

        expect(rerolarDados(pedido, sortearEmOrdem(5, 3)).total).toBe(18);
    });

    it("para no limite, rola cada dado uma vez e fica com o novo, mesmo pior", () => {
        const pedido = { rolada, escolhidos: [3, 3, 9, 0], rerolagens: 1 };

        expect(rerolarDados(pedido, sortearEmOrdem(1)).total).toBe(8);
    });

    it("rerolar os piores deixa os de 4 ou mais", () => {
        expect(rerolarPiores(rolada, 4, sortearEmOrdem(5, 3)).total).toBe(18);
    });
});

describe("ordenarRodada — livro, Combate: Iniciativa e Reações", () => {
    it("vale o resultado, depois a Destreza e depois o jogador", () => {
        const ordem = ordenarRodada([
            criarParticipante("criatura"),
            criarParticipante("jogador", { ehJogador: true }),
            criarParticipante("ágil", { destreza: 5 }),
            criarParticipante("maior", { resultado: 12 }),
        ]);

        expect(ordem.map(({ id }) => id)).toEqual(["maior", "ágil", "jogador", "criatura"]);
    });

    it("quem tem Destreza 0 ou negativa age por último, pela mesma ordem entre eles", () => {
        const ordem = ordenarRodada([
            criarParticipante("lento", { destreza: 0, resultado: 1 }),
            criarParticipante("lento com Tática", { destreza: -1, resultado: 30 }),
            criarParticipante("comum", { resultado: 2 }),
        ]);

        expect(ordem.map(({ id }) => id)).toEqual(["comum", "lento com Tática", "lento"]);
    });

    it("só a mesa separa dois jogadores iguais", () => {
        const jogador = criarParticipante("a", { ehJogador: true });

        expect(estaoEmpatados(jogador, { ...jogador, id: "b" })).toBe(true);
        expect(estaoEmpatados(jogador, criarParticipante("b"))).toBe(false);
    });
});
