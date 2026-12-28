import { describe, expect, it } from "vitest";

import { AlcanceEnum, AtributoEnum, CriterioRolagemEnum, NumeroAgenteEnum } from "../enums";
import { criarAtributos } from "../_livro/atributos";
import {
    calcularDadosIniciativa, calcularDadosTeste, calcularDeslocamento, calcularDtAtributo,
    calcularDtPersonagem, calcularPercepcao, calcularRerolagensIniciativa, calcularValorTeste,
    deslocarAlcance, lerTeste, montarRolagemTeste, obterBonusDtEmpilhamento, ordenarIniciativa,
} from "./testes";

const { MAIOR, PIOR } = CriterioRolagemEnum;

describe("rolagem — livro, Testes", () => {
    it.each([
        [3, 3, MAIOR], [1, 1, MAIOR], [0, 2, PIOR], [-1, 3, PIOR], [-2, 4, PIOR],
    ])("%i dados: rola %i e usa o %s", (dados, quantidade, criterio) => {
        expect(montarRolagemTeste(dados)).toEqual({ quantidade, criterio });
    });

    it("soma dados ganhos e perdidos depois da conversão, e o Nível no valor fixo", () => {
        const dto = {
            atributo: AtributoEnum.LUTA, atributos: criarAtributos({ LUTA: 4 }), nivel: 7,
            bonus: [{
                numero: NumeroAgenteEnum.DADOS_TESTE, atributo: AtributoEnum.LUTA,
                origem: "Cãimbra", valor: -1,
            }],
        };
        expect(calcularDadosTeste(dto).total).toBe(2);
        expect(calcularValorTeste(dto).total).toBe(7);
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
    const calcular = (valor: number, nivel: number): number => calcularDtAtributo({
        atributo: AtributoEnum.INTELECTO, atributos: criarAtributos({ INTELECTO: valor }), nivel,
    }).total;

    it("dá 23 no exemplo do livro e vai de 10 a 42", () => {
        expect(calcular(3, 7)).toBe(23);
        expect([calcular(0, 0), calcular(3, 0), calcular(6, 20)]).toEqual([10, 16, 42]);
        expect(calcular(-1, 0)).toBe(8);
    });

    it("dá a DT de personagem: 10, 20 no Nível 7 e 40 no Nível 20", () => {
        expect([0, 1, 7, 20].map((nivel) => calcularDtPersonagem({ nivel }).total))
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
        expect(calcularDadosIniciativa({ destreza: 4 }).total).toBe(4);
        expect(calcularDadosIniciativa({ destreza: 0 }).total).toBe(0);
        expect(calcularDadosIniciativa({ destreza: -1, bonus }).total).toBe(2);
    });

    it.each([[4, 2, 2], [2, 5, 2], [3, 0, 0], [3, -1, 0], [0, 3, 0], [-1, 3, 0]])(
        "com %i dados e Sentidos %i, rerola até %i", (dados, sentidos, esperado) => {
            expect(calcularRerolagensIniciativa(dados, sentidos)).toBe(esperado);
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

describe("calcularDeslocamento — livro, Deslocamento", () => {
    it.each([[-1, 8], [0, 8], [1, 9], [4, 9], [5, 10], [6, 10]])(
        "Destreza %i dá %i m", (destreza, metros) => {
            expect(calcularDeslocamento({ destreza }).total).toBe(metros);
        });

    it("Lento corta pela metade, para baixo, depois dos bônus", () => {
        const bonus = [{ numero: NumeroAgenteEnum.DESLOCAMENTO, origem: "Enrijecido", valor: -2 }];
        expect(calcularDeslocamento({ destreza: 1, lento: true }).total).toBe(4);
        expect(calcularDeslocamento({ destreza: 1, lento: true, bonus }).total).toBe(3);
    });
});

describe("calcularPercepcao — livro, Área de Percepção", () => {
    const { CORPO_A_CORPO, CURTO, MEDIO, LONGO, LONGINQUO } = AlcanceEnum;

    it.each([[0, CURTO], [1, MEDIO], [2, MEDIO], [3, LONGO], [4, LONGO], [5, LONGINQUO]])(
        "Sentidos %i enxerga em alcance %s", (sentidos, area) => {
            expect(calcularPercepcao({ sentidos }).area).toBe(area);
        });

    it("Breu tira um alcance; sem visão, vale a audição; sem as duas, só o que encosta", () => {
        expect(calcularPercepcao({ sentidos: 3, breu: true }).area).toBe(MEDIO);
        expect(calcularPercepcao({ sentidos: 6, semVisao: true }))
            .toEqual({ visao: null, audicao: CURTO, area: CURTO });
        expect(calcularPercepcao({ sentidos: 6, semVisao: true, semAudicao: true }).area)
            .toBe(CORPO_A_CORPO);
    });

    it("não passa das pontas da tabela de alcances", () => {
        expect(deslocarAlcance(LONGINQUO, 2)).toBe(LONGINQUO);
        expect(deslocarAlcance(CURTO, -3)).toBe(CORPO_A_CORPO);
    });
});
