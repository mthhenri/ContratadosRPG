import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente } from "../comum";
import { AlcanceEnum, AtributoEnum, CriterioRolagemEnum, NumeroAgenteEnum } from "../enums";
import { CalculadorTestes } from "./calculador-testes";
import { montarRolagemTeste } from "./leitura-teste";

const { FORCA, LUTA, SENTIDOS } = AtributoEnum;
const { DADOS_TESTE, DT_ATRIBUTO, DT_PERSONAGEM, VALOR_TESTE } = NumeroAgenteEnum;
const { MAIOR, PIOR } = CriterioRolagemEnum;

/** O motor de um agente com um atributo diferente dos outros. */
function criarMotor(atributo: AtributoEnum, valor: number, nivel = 0): CalculadorTestes {
    return new CalculadorTestes(new BaseAgente(nivel, criarAtributos({ [atributo]: valor })));
}

describe("calcularDados — livro, Testes", () => {
    // A tabela do livro: atributo, dados, quantos D20 rolar e qual vale.
    it.each([
        [-1, -1, 3, PIOR], [0, 0, 2, PIOR], [1, 1, 1, MAIOR], [2, 2, 2, MAIOR], [3, 2, 2, MAIOR],
        [4, 3, 3, MAIOR], [5, 3, 3, MAIOR], [6, 4, 4, MAIOR], [7, 4, 4, MAIOR], [10, 6, 6, MAIOR],
    ])("atributo %i dá %i dados: rola %i e vale o %s", (valor, dados, quantidade, criterio) => {
        const { total } = criarMotor(LUTA, valor).calcularDados(LUTA);

        expect(total).toBe(dados);
        expect(montarRolagemTeste(total)).toEqual({ quantidade, criterio });
    });

    it("segue o exemplo do livro: 1 dado com −3 fica com −2 e rola 4, valendo o pior", () => {
        const bonus = [{ numero: DADOS_TESTE, atributo: LUTA, origem: "Penalidade", valor: -3 }];
        const agente = new BaseAgente(0, criarAtributos({ LUTA: 1 }), { bonus });
        const conta = new CalculadorTestes(agente).calcularDados(LUTA);

        expect(conta).toEqual({
            total: -2,
            parcelas: [{ origem: "Luta", valor: 1 }, { origem: "Penalidade", valor: -3 }],
        });
        expect(montarRolagemTeste(conta.total)).toEqual({ quantidade: 4, criterio: PIOR });
    });
});

describe("calcularValorFixo — livro, Testes", () => {
    it("soma o Nível e só os bônus do atributo testado, com o ajuste no fim", () => {
        const agente = new BaseAgente(7, criarAtributos({}), {
            bonus: [
                { numero: VALOR_TESTE, atributo: LUTA, origem: "Lesão Grave", valor: -3 },
                { numero: VALOR_TESTE, atributo: FORCA, origem: "Outro atributo", valor: 9 },
                { numero: DADOS_TESTE, atributo: LUTA, origem: "Outro número", valor: 9 },
            ],
            ajustes: [{ numero: VALOR_TESTE, atributo: LUTA, diferenca: 1 }],
        });

        expect(new CalculadorTestes(agente).calcularValorFixo(LUTA)).toEqual({
            total: 5,
            parcelas: [
                { origem: "Nível", valor: 7 },
                { origem: "Lesão Grave", valor: -3 },
                { origem: "Ajuste", valor: 1 },
            ],
        });
    });
});

describe("DTs — livro, DTs de Atributos", () => {
    it("segue o exemplo do livro: 10 + 7 + 6 = 23, com a conta aberta", () => {
        expect(criarMotor(FORCA, 3, 7).calcularDt(FORCA)).toEqual({
            total: 23,
            parcelas: [
                { origem: "Base", valor: 10 },
                { origem: "Nível", valor: 7 },
                { origem: "Força", valor: 6, detalhe: "3 × 2" },
            ],
        });
    });

    it("vai de 10 a 16 no Nível 0 e chega a 42 no Nível 20", () => {
        expect(criarMotor(FORCA, 0, 0).calcularDt(FORCA).total).toBe(10);
        expect(criarMotor(FORCA, 3, 0).calcularDt(FORCA).total).toBe(16);
        expect(criarMotor(FORCA, 6, 20).calcularDt(FORCA).total).toBe(42);
    });

    it("a DT de personagem vai de 10 a 40 e arredonda para baixo", () => {
        const totais = [0, 1, 7, 20].map((nivel) =>
            criarMotor(FORCA, 1, nivel).calcularDtPersonagem().total);

        expect(totais).toEqual([10, 11, 20, 40]);
    });

    it("cada DT recebe só os bônus dela", () => {
        const bonus = [
            { numero: DT_ATRIBUTO, atributo: FORCA, origem: "Da Força", valor: 1 },
            { numero: DT_PERSONAGEM, origem: "De personagem", valor: 4 },
        ];
        const motor = new CalculadorTestes(
            new BaseAgente(0, criarAtributos({ FORCA: 0, LUTA: 0 }), { bonus }),
        );

        expect(motor.calcularDt(FORCA).total).toBe(11);
        expect(motor.calcularDt(LUTA).total).toBe(10);
        expect(motor.calcularDtPersonagem().total).toBe(14);
    });
});

describe("calcularPercepcao — livro, Área de Percepção", () => {
    const { CORPO_A_CORPO, CURTO, MEDIO, LONGO, LONGINQUO } = AlcanceEnum;

    it.each([
        [-1, CURTO], [0, CURTO], [1, MEDIO], [2, MEDIO], [3, LONGO], [4, LONGO], [5, LONGINQUO],
    ])("com Sentidos %i, a visão é %s", (valor, visao) => {
        expect(criarMotor(SENTIDOS, valor).calcularPercepcao())
            .toEqual({ visao, audicao: CURTO, area: visao });
    });

    it("o Breu tira um alcance da visão, e a audição segura o curto", () => {
        expect(criarMotor(SENTIDOS, 3).calcularPercepcao({ breu: true }).area).toBe(MEDIO);
        expect(criarMotor(SENTIDOS, 0).calcularPercepcao({ breu: true }))
            .toEqual({ visao: CORPO_A_CORPO, audicao: CURTO, area: CURTO });
    });

    it("sem um sentido vale o outro, e sem os dois, só o que encosta", () => {
        const motor = criarMotor(SENTIDOS, 6);

        expect(motor.calcularPercepcao({ semVisao: true }).area).toBe(CURTO);
        expect(motor.calcularPercepcao({ semAudicao: true }).area).toBe(LONGINQUO);
        expect(motor.calcularPercepcao({ semVisao: true, semAudicao: true }).area)
            .toBe(CORPO_A_CORPO);
    });

    it("Ver Sem Olhos garante o alcance curto", () => {
        const entrada = { semVisao: true, semAudicao: true, verSemOlhos: true };

        expect(criarMotor(SENTIDOS, 6).calcularPercepcao(entrada).area).toBe(CURTO);
    });
});
