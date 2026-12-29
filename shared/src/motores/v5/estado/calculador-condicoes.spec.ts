import { describe, expect, it } from "vitest";

import { AtributoEnum, CondicaoEnum, NumeroAgenteEnum, ReacaoEnum } from "../enums";
import { CalculadorCondicoes } from "./calculador-condicoes";

const {
    AGARRADO, BREU, CAIDO, CEGO, ELETRIFICADO, ENLOUQUECIDO, ENRIJECIDO, ESCURIDAO, EXPOSTO,
    HESITANTE, IMOBILIZADO, INCONSCIENTE, LENTO, MORRENDO, VULNERAVEL,
} = CondicaoEnum;
const { ESQUIVAR, BLOQUEAR, RESISTIR } = ReacaoEnum;
const { DEFESA, DESLOCAMENTO } = NumeroAgenteEnum;

const criarMotor = (...condicoes: readonly CondicaoEnum[]): CalculadorCondicoes =>
    new CalculadorCondicoes({ condicoes });

describe("vigentes — livro, Condições e Zerando a Vida e Morrendo", () => {
    it("Morrendo traz Inconsciente, que traz Vulnerável", () => {
        expect(criarMotor(MORRENDO).vigentes).toEqual([
            { condicao: MORRENDO },
            { condicao: INCONSCIENTE, causa: MORRENDO },
            { condicao: VULNERAVEL, causa: INCONSCIENTE },
        ]);
    });

    it("quem acordou fica Exposto e Lento, e a Maestria De Pé não traz nada", () => {
        const listar = (extra: object): readonly CondicaoEnum[] =>
            new CalculadorCondicoes({ condicoes: [MORRENDO], ...extra })
                .vigentes.map(({ condicao }) => condicao);

        expect(listar({ acordado: true })).toEqual([MORRENDO, EXPOSTO, LENTO]);
        expect(listar({ dePe: true })).toEqual([MORRENDO]);
    });
});

describe("listarBonus — livro, Condições", () => {
    it("a mesma condição não se acumula com ela mesma", () => {
        expect(criarMotor(EXPOSTO, CAIDO).listarBonus())
            .toEqual([{ origem: "Exposto", valor: -2, numero: DEFESA }]);
    });

    it("reduções diferentes se somam, com o nome de quem as trouxe", () => {
        expect(criarMotor(CAIDO, VULNERAVEL, ENRIJECIDO).listarBonus()).toEqual([
            { origem: "Vulnerável", valor: -5, numero: DEFESA },
            { origem: "Enrijecido", valor: -2, numero: DESLOCAMENTO },
            { origem: "Exposto (Caído)", valor: -2, numero: DEFESA },
        ]);
    });

    it("não enxergar por dois motivos conta uma vez, pelo pior", () => {
        const origens = criarMotor(BREU, ESCURIDAO, CEGO).listarBonus()
            .map(({ origem, valor }) => `${origem} ${valor}`);

        expect(new Set(origens)).toEqual(new Set(["Cego -2"]));
        expect(origens).toHaveLength(4);
    });
});

describe("calcularDadoDevolvido — livro, Maestrias (Ver Sem Olhos)", () => {
    it("devolve 1 dado só nos testes pela visão de quem não enxerga", () => {
        expect(criarMotor(CEGO).calcularDadoDevolvido(AtributoEnum.PONTARIA)).toBe(1);
        expect(criarMotor(CEGO).calcularDadoDevolvido(AtributoEnum.VIGOR)).toBe(0);
        expect(criarMotor().calcularDadoDevolvido(AtributoEnum.PONTARIA)).toBe(0);
    });
});

describe("obterRestricoes — livro, Condições", () => {
    it.each([
        [ELETRIFICADO, [BLOQUEAR, RESISTIR]],
        [ENLOUQUECIDO, [ESQUIVAR]],
        [AGARRADO, [ESQUIVAR, BLOQUEAR, RESISTIR]],
        [HESITANTE, []],
        [IMOBILIZADO, []],
        [VULNERAVEL, []],
    ])("com %s, sobram as reações do livro", (condicao, reacoes) => {
        expect(criarMotor(condicao).obterRestricoes().reacoes).toEqual(reacoes);
    });

    it("quem só pode Esquivar e não pode Esquivar não reage", () => {
        expect(criarMotor(ELETRIFICADO, ENLOUQUECIDO).obterRestricoes().reacoes).toEqual([]);
    });

    it.each([
        [INCONSCIENTE, false, false, 0],
        [AGARRADO, false, false, 1],
        [HESITANTE, true, true, 1],
        [CEGO, true, false, 2],
        [VULNERAVEL, true, true, 2],
    ])("%s: ataca %s, mira %s e tem %i ações", (condicao, podeAtacar, podeMirar, acoes) => {
        expect(criarMotor(condicao).obterRestricoes())
            .toMatchObject({ podeAtacar, podeSeDeslocar: podeAtacar, podeMirar, acoes });
    });
});
