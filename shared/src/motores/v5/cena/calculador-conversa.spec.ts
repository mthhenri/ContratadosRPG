import { describe, expect, it } from "vitest";

import {
    AbordagemSocialEnum, AcaoInvestigacaoEnum, NivelCooperacaoEnum, TipoAcaoEnum,
} from "../enums";
import {
    calcularCooperacaoInicial, CalculadorConversa, obterNivelCooperacao,
} from "./calculador-conversa";
import { calcularAcaoInvestigacao } from "./investigacao";

/** A Cooperação depois de um teste contra DT 15, com quem estava em 5. */
function testar(resultado: number, parcial: object = {}): number {
    return new CalculadorConversa({ cooperacao: 5 })
        .avaliarTeste({ resultado, dt: 15, ...parcial }).cooperacao;
}

describe("CalculadorConversa — livro, Interação Social", () => {
    it("o teste muda 1, e muda 2 no crítico ou por 10 ou mais", () => {
        expect([15, 24, 25, 14, 6, 5].map((resultado) => testar(resultado)))
            .toEqual([6, 6, 7, 4, 4, 3]);
        expect(testar(15, { critico: true })).toBe(7);
    });

    it("a Boa Impressão segura a falha em 1, e a Eloquência a ignora", () => {
        expect(testar(2, { boaImpressao: true })).toBe(4);
        expect(testar(2, { falhaIgnorada: true })).toBe(5);
    });

    it("chegar a 0 encerra a conversa, e só o sucesso traz resposta", () => {
        const conversa = new CalculadorConversa({ cooperacao: 1 });

        expect(conversa.avaliarTeste({ resultado: 10, dt: 15 })).toEqual({
            cooperacao: 0, nivel: NivelCooperacaoEnum.HOSTIL, responde: false, encerrada: true,
        });
    });

    it("com quem começou Hostil, cada um tenta uma vez", () => {
        const hostil = new CalculadorConversa({ cooperacao: 0, comecouHostil: true });

        expect([hostil.podeTentar(), hostil.podeTentar(undefined, true)]).toEqual([true, false]);
        expect(new CalculadorConversa({ cooperacao: 0 }).podeTentar()).toBe(false);
    });

    it("a Autoridade que falhou não volta com a mesma pessoa", () => {
        const { AUTORIDADE } = AbordagemSocialEnum;
        const conversa = new CalculadorConversa({ cooperacao: 5, falharam: [AUTORIDADE] });

        expect(conversa.podeTentar(AUTORIDADE)).toBe(false);
        expect(conversa.podeTentar()).toBe(true);
    });

    it("a Boa Impressão soma 2 no começo, até 10", () => {
        expect([calcularCooperacaoInicial(4, true), calcularCooperacaoInicial(9, true)])
            .toEqual([6, 10]);
        expect([0, 1, 3, 6, 9, 10].map(obterNivelCooperacao))
            .toEqual(Object.values(NivelCooperacaoEnum));
    });
});

describe("calcularAcaoInvestigacao — livro, Investigação durante Combate", () => {
    const { EXAMINAR, PESQUISAR, VASCULHAR, VIGIAR } = AcaoInvestigacaoEnum;

    it("fora de combate, Vigiar leva 2 turnos e soma 2 dados", () => {
        expect(calcularAcaoInvestigacao({ acao: VIGIAR }))
            .toEqual({ gasta: null, turnos: 2, dados: 2, valor: 0, danoInterrompe: false });
        expect(calcularAcaoInvestigacao({ acao: VIGIAR, emCombate: true })).toBeNull();
    });

    it("Vasculhar perde 5, menos como ação completa", () => {
        const vasculhar = { acao: VASCULHAR, emCombate: true };

        expect(calcularAcaoInvestigacao(vasculhar))
            .toMatchObject({ gasta: TipoAcaoEnum.PADRAO, dados: -1, valor: -5 });
        expect(calcularAcaoInvestigacao({ ...vasculhar, completa: true }))
            .toMatchObject({ gasta: TipoAcaoEnum.COMPLETA, dados: -1, valor: 0 });
    });

    it("Pesquisar gasta o turno, e o dano interrompe Examinar", () => {
        expect(calcularAcaoInvestigacao({ acao: PESQUISAR, emCombate: true })?.gasta)
            .toBe(TipoAcaoEnum.TURNO);
        expect(calcularAcaoInvestigacao({ acao: EXAMINAR, emCombate: true })?.danoInterrompe)
            .toBe(true);
    });
});
