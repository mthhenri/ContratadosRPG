import { describe, expect, it } from "vitest";

import { CondicaoEnum, ItemEnum } from "../enums";
import type { AgenteEstadoDto as Estado } from "../gravacao/gravacao.dtos";
import { criarFichaVazia } from "../preparador";
import { AplicadorTurno, contarFinsTurno } from "./aplicador-turno";
import { cobrarHabilidades } from "./cobranca";
import {
    acumularCondicao, contarTurnoCondicoes, montarCondicaoCombate,
} from "./condicoes-combate";

function criarMotor(estado: Partial<Estado>): AplicadorTurno {
    const vazia = criarFichaVazia("Agente");

    return new AplicadorTurno({ ...vazia, estado: { ...vazia.estado, ...estado } }, () => "novo");
}

const COMECO = [
    { tipo: "DEFINIR", parte: "estado.emTurno", valor: true },
    { tipo: "DEFINIR", parte: "estado.gastoTurno", valor: 0 },
];
const FIM = { tipo: "DEFINIR", parte: "estado.emTurno", valor: false };

describe("AplicadorTurno — livro, Cálculos (Duração) e Condições", () => {
    it("a condição conta no fim do turno, e no último sai", () => {
        const motor = criarMotor({
            condicoes: [
                { id: "a", condicao: CondicaoEnum.LENTO, turnos: 2 },
                { id: "b", condicao: CondicaoEnum.CEGO, turnos: 1 },
                { id: "c", condicao: CondicaoEnum.CAIDO },
            ],
        });

        expect(motor.comecar()).toEqual(COMECO);
        expect(motor.terminar()).toEqual([
            FIM,
            { tipo: "SOMAR", parte: "estado.condicoes", id: "a", campo: "turnos", diferenca: -1 },
            { tipo: "TIRAR", parte: "estado.condicoes", id: "b" },
        ]);
    });

    it("a Adrenalina conta no começo e deixa Cansado por 1 turno quando acaba", () => {
        const motor = criarMotor({
            itensAtivos: [{ id: "a", item: ItemEnum.ADRENALINA, turnos: 1 }],
        });
        const elemento = { id: "novo", condicao: CondicaoEnum.CANSADO, turnos: 1 };

        expect(motor.terminar()).toEqual([FIM]);
        expect(motor.comecar()).toEqual([
            ...COMECO,
            { tipo: "TIRAR", parte: "estado.itensAtivos", id: "a" },
            { tipo: "POR", parte: "estado.condicoes", elemento },
        ]);
    });

    it("o Adesivo de Liberação Lenta dá 2 + Nível de Energia no começo", () => {
        const motor = criarMotor({
            itensAtivos: [{ id: "a", item: ItemEnum.ADESIVO_DE_LIBERACAO_LENTA, turnos: 4 }],
        });

        expect(motor.comecar())
            .toContainEqual({ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: 2 });
    });

    it("a Insolação tira a ação padrão de um turno só", () => {
        const parte = "estado.acaoPadraoPerdida";

        expect(criarMotor({ acaoPadraoPerdida: "PROXIMO" }).comecar())
            .toContainEqual({ tipo: "DEFINIR", parte, valor: "AGORA" });
        expect(criarMotor({ acaoPadraoPerdida: "AGORA" }).terminar())
            .toContainEqual({ tipo: "DEFINIR", parte, valor: null });
    });

    it("até o fim do próximo turno são 2 fins no próprio turno e 1 fora dele", () => {
        expect([contarFinsTurno(true), contarFinsTurno(false)]).toEqual([2, 1]);
    });
});

describe("cobrarHabilidades — livro, Energia e Limites de Energia", () => {
    it("soma a Energia de todas, e a Personalidade fica fora do limite", () => {
        const cobradas = [
            { codigo: "a", custo: 2 }, { codigo: "a", custo: 2 },
            { codigo: "p", custo: 3, foraDoLimite: true },
        ];

        expect(cobrarHabilidades([{ id: "a", turno: 1, cena: 4 }], cobradas)).toEqual([
            { tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -7 },
            { tipo: "SOMAR", parte: "estado.gastoTurno", diferenca: 4 },
            { tipo: "POR", parte: "estado.usos", elemento: { id: "a", turno: 3, cena: 6 } },
            { tipo: "POR", parte: "estado.usos", elemento: { id: "p", turno: 1, cena: 1 } },
        ]);
    });

    it("uma Passiva só conta a vez", () => {
        expect(cobrarHabilidades([], [{ codigo: "a", custo: 0 }])).toHaveLength(1);
    });
});

describe("acumularCondicao — livro, Condições de Dano", () => {
    const novo = { faces: 8, turnos: 3, maximo: 2 };

    it("começa em 1, soma até o máximo e renova o prazo", () => {
        const primeiro = acumularCondicao(null, novo);

        expect(primeiro).toEqual({ acumulos: 1, faces: 8, turnos: 3 });
        expect(acumularCondicao({ ...primeiro!, turnos: 1 }, novo))
            .toEqual({ acumulos: 2, faces: 8, turnos: 3 });
    });

    it("no máximo, só o prazo renova, e o dado continua o mesmo", () => {
        expect(acumularCondicao({ acumulos: 2, faces: 8, turnos: 1 }, { ...novo, faces: 4 }))
            .toEqual({ acumulos: 2, faces: 8, turnos: 3 });
    });

    it("quem tem máximo menor não tira os acúmulos que outro pôs", () => {
        expect(acumularCondicao({ acumulos: 5, faces: 8, turnos: 2 }, novo)?.acumulos).toBe(5);
    });

    it("um golpe de prazo menor não encurta a condição", () => {
        expect(acumularCondicao({ acumulos: 1, faces: 8, turnos: 4 }, novo)?.turnos).toBe(4);
    });

    it("com Intelecto 0, nada entra", () => {
        expect(acumularCondicao(null, { ...novo, maximo: 0 })).toBeNull();
    });

    it("no Corroído, os acúmulos de outro tipo contam para o mesmo máximo", () => {
        expect(acumularCondicao(null, { ...novo, emOutroTipo: 1 })?.acumulos).toBe(1);
        expect(acumularCondicao(null, { ...novo, emOutroTipo: 2 })).toBeNull();
    });
});

describe("condições de quem não tem ficha", () => {
    it("ganham o nome do livro, e ninguém perde o turno sozinho", () => {
        expect(montarCondicaoCombate({ condicao: CondicaoEnum.ATORDOADO, turnos: 1 })).toEqual({
            nome: "Atordoado", condicao: CondicaoEnum.ATORDOADO, rodadasRestantes: 1,
            perdeTurno: false,
        });
    });

    it("contam um turno, e a sem tempo fica", () => {
        const [curta, longa, fixa] = [1, 3, null].map((rodadasRestantes) => ({ rodadasRestantes }));

        expect(contarTurnoCondicoes([curta, longa, fixa])).toEqual({
            condicoes: [{ rodadasRestantes: 2 }, fixa], expiradas: [curta],
        });
    });
});
