import { describe, expect, it } from "vitest";

import { repetirAtributo } from "../atributos";
import { CalculadorIniciativa, limitarRerolagens } from "../combate/calculador-iniciativa";
import { BaseAgente, type BonusDto as Bonus } from "../comum";
import { CalculadorDeslocamento, type EntradaDeslocamento } from "../deslocamento";
import { AlcanceEnum, AtributoEnum, CriterioRolagemEnum, NumeroAgenteEnum } from "../enums";
import { criarAtributos } from "../_livro/atributos";
import {
    CalculadorTestes, deslocarAlcance, lerTeste, montarRolagemTeste, obterBonusDtEmpilhamento,
    ordenarIniciativa, type EntradaPercepcao,
} from "./index";

const { MAIOR, PIOR } = CriterioRolagemEnum;

describe("rolagem — livro, Testes", () => {
    it.each([
        [3, 3, MAIOR], [1, 1, MAIOR], [0, 2, PIOR], [-1, 3, PIOR], [-2, 4, PIOR],
    ])("%i dados: rola %i e usa o %s", (dados, quantidade, criterio) => {
        expect(montarRolagemTeste(dados)).toEqual({ quantidade, criterio });
    });

    it("soma dados ganhos e perdidos depois da conversão, e o Nível no valor fixo", () => {
        const testes = new CalculadorTestes(new BaseAgente(7, criarAtributos({ LUTA: 4 }), {
            bonus: [{
                numero: NumeroAgenteEnum.DADOS_TESTE, atributo: AtributoEnum.LUTA,
                origem: "Cãimbra", valor: -1,
            }],
        }));
        expect(testes.calcularDados(AtributoEnum.LUTA).total).toBe(2);
        expect(testes.calcularValorFixo(AtributoEnum.LUTA).total).toBe(7);
    });
});

describe("lerTeste — livro, Crítico", () => {
    it("soma +2 no crítico, além do valor fixo", () => {
        expect(lerTeste({ rolados: [20, 3], criterio: MAIOR, valorFixo: 7 }))
            .toEqual({ dado: 20, critico: true, total: 29 });
        expect(lerTeste({ rolados: [19, 3], criterio: MAIOR, valorFixo: 7 }).critico).toBe(false);
    });

    it("no pior dado, só é crítico se o próprio pior estiver na margem", () => {
        expect(lerTeste({ rolados: [20, 12], criterio: PIOR, valorFixo: 0 }))
            .toEqual({ dado: 12, critico: false, total: 12 });
        expect(lerTeste({ rolados: [20, 19], criterio: PIOR, valorFixo: 0, margemCritico: 2 }))
            .toEqual({ dado: 19, critico: true, total: 21 });
    });
});

describe("DTs — livro, DTs de Atributos", () => {
    const criar = (nivel: number, valor = 0): CalculadorTestes =>
        new CalculadorTestes(new BaseAgente(nivel, criarAtributos({ INTELECTO: valor })));
    const calcular = (valor: number, nivel: number): number =>
        criar(nivel, valor).calcularDt(AtributoEnum.INTELECTO).total;

    it("dá 23 no exemplo do livro e vai de 10 a 42", () => {
        expect(calcular(3, 7)).toBe(23);
        expect([calcular(0, 0), calcular(3, 0), calcular(6, 20)]).toEqual([10, 16, 42]);
        expect(calcular(-1, 0)).toBe(8);
    });

    it("dá a DT de personagem: 10, 20 no Nível 7 e 40 no Nível 20", () => {
        expect([0, 1, 7, 20].map((nivel) => criar(nivel).calcularDtPersonagem().total))
            .toEqual([10, 11, 20, 40]);
    });

    it("soma 0, 2 e 5 por empilhamento de condição", () => {
        expect([1, 2, 3].map(obterBonusDtEmpilhamento)).toEqual([0, 2, 5]);
        expect(() => obterBonusDtEmpilhamento(4)).toThrow(RangeError);
    });
});

describe("Iniciativa — livro, Combate: Iniciativa e Reações", () => {
    it("rola o valor da Destreza, sem converter; de 0 para baixo, só os dados de fora", () => {
        const bonus = [{ numero: NumeroAgenteEnum.DADOS_INICIATIVA, origem: "Tática", valor: 2 }];
        const contar = (destreza: number, somas: readonly Bonus[] = []): number =>
            new CalculadorIniciativa(
                new BaseAgente(0, repetirAtributo(destreza), { bonus: somas }),
            ).calcularDados().total;
        expect(contar(4)).toBe(4);
        expect(contar(0)).toBe(0);
        expect(contar(-1, bonus)).toBe(2);
    });

    it.each([[4, 2, 2], [2, 5, 2], [3, 0, 0], [3, -1, 0], [0, 3, 0], [-1, 3, 0]])(
        "com %i dados e Sentidos %i, rerola até %i", (dados, sentidos, esperado) => {
            expect(limitarRerolagens(dados, sentidos)).toBe(esperado);
        });

    it("põe Destreza 0 no fim, desempata pela Destreza e dá a vez ao jogador", () => {
        const ordem = ordenarIniciativa([
            { id: "lento", destreza: 0, resultado: 30, ehJogador: true },
            { id: "criatura", destreza: 3, resultado: 12, ehJogador: false },
            { id: "jogador", destreza: 3, resultado: 12, ehJogador: true },
            { id: "agil", destreza: 5, resultado: 12, ehJogador: false },
            { id: "primeiro", destreza: 1, resultado: 20, ehJogador: true },
        ]);
        expect(ordem.map(({ id }) => id))
            .toEqual(["primeiro", "agil", "jogador", "criatura", "lento"]);
    });
});

describe("CalculadorDeslocamento — livro, Deslocamento", () => {
    const andar = (
        destreza: number, cortes?: EntradaDeslocamento, bonus: readonly Bonus[] = [],
    ): number => new CalculadorDeslocamento(
        new BaseAgente(0, repetirAtributo(destreza), { bonus }),
    ).calcularMetros(cortes).total;

    it.each([[-1, 8], [0, 8], [1, 9], [4, 9], [5, 10], [6, 10]])(
        "Destreza %i dá %i m", (destreza, metros) => {
            expect(andar(destreza)).toBe(metros);
        });

    it("Lento corta pela metade, para baixo, depois dos bônus", () => {
        const bonus = [{ numero: NumeroAgenteEnum.DESLOCAMENTO, origem: "Enrijecido", valor: -2 }];
        expect(andar(1, { lento: true })).toBe(4);
        expect(andar(1, { lento: true }, bonus)).toBe(3);
    });
});

describe("CalculadorTestes, percepção — livro, Área de Percepção", () => {
    const { CORPO_A_CORPO, CURTO, MEDIO, LONGO, LONGINQUO } = AlcanceEnum;
    const perceber = (sentidos: number, entrada?: EntradaPercepcao) =>
        new CalculadorTestes(new BaseAgente(0, repetirAtributo(sentidos)))
            .calcularPercepcao(entrada);

    it.each([[0, CURTO], [1, MEDIO], [2, MEDIO], [3, LONGO], [4, LONGO], [5, LONGINQUO]])(
        "Sentidos %i enxerga em alcance %s", (sentidos, area) => {
            expect(perceber(sentidos).area).toBe(area);
        });

    it("Breu tira um alcance; sem visão, vale a audição; sem as duas, só o que encosta", () => {
        expect(perceber(3, { breu: true }).area).toBe(MEDIO);
        expect(perceber(6, { semVisao: true }))
            .toEqual({ visao: null, audicao: CURTO, area: CURTO });
        expect(perceber(6, { semVisao: true, semAudicao: true }).area)
            .toBe(CORPO_A_CORPO);
    });

    it("não passa das pontas da tabela de alcances", () => {
        expect(deslocarAlcance(LONGINQUO, 2)).toBe(LONGINQUO);
        expect(deslocarAlcance(CURTO, -3)).toBe(CORPO_A_CORPO);
    });
});
