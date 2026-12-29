import { describe, expect, it } from "vitest";

import { HabilidadeEnum, ManobraFurtivaEnum, ModoFurtivoEnum, TipoAcaoEnum } from "../enums";
import {
    calcularBusca, CalculadorBusca, calcularPerdaAmeaca, contarAcertosBusca,
} from "./calculador-busca";
import { CalculadorFurtividade } from "./calculador-furtividade";
import {
    contarAcertosManobra, esconderAgente, passarFurtividade, perderFurtividade, reduzirRuido,
} from "./furtividade";

const { CAMUFLAGEM_RAPIDA, GATUNO, PASSOS_FURTIVOS } = HabilidadeEnum;
const { CAUTELOSO, DESCUIDADO, NORMAL } = ModoFurtivoEnum;

function criarMotor(destreza: number, ...habilidades: HabilidadeEnum[]): CalculadorFurtividade {
    return new CalculadorFurtividade({ destreza, habilidades });
}

describe("CalculadorFurtividade — livro, Furtividade e Agir em Silêncio", () => {
    it("não começa abaixo de Destreza × 5 + 10, nem de 50 vindo de um esconderijo", () => {
        expect(criarMotor(4).calcularMinima()).toBe(30);
        expect([12, 77].map((rolado) => criarMotor(4).calcularInicial(rolado))).toEqual([30, 77]);
        expect(criarMotor(4).calcularMinima(true)).toBe(50);
        expect(criarMotor(9).calcularMinima(true)).toBe(55);
    });

    it("Esconder-se é ação padrão e rola 1 D10 da reserva", () => {
        const motor = criarMotor(3);

        expect(motor.calcularReserva()).toBe(3);
        expect(motor.obterAcaoEsconder()).toBe(TipoAcaoEnum.PADRAO);
        expect(motor.contarDadosEsconder(3)).toBe(1);
        expect(motor.contarDadosEsconder(0)).toBe(0);
        expect(motor.contarDadosEsconder(0, true)).toBe(1);
    });

    it("o Gatuno e a Camuflagem Rápida mudam o Esconder-se", () => {
        expect(criarMotor(3, GATUNO).obterAcaoEsconder()).toBe(TipoAcaoEnum.MOVIMENTO);
        expect([3, 1].map((reserva) => criarMotor(3, CAMUFLAGEM_RAPIDA)
            .contarDadosEsconder(reserva))).toEqual([2, 1]);
    });

    it("o Ruído segue o modo, e os Passos Furtivos perdoam falhar por até 5", () => {
        const falha = { resultado: 10, dt: 15 };
        const sucesso = { resultado: 15, dt: 15 };

        expect([CAUTELOSO, NORMAL, DESCUIDADO].map((modo) => criarMotor(1)
            .calcularRuido(modo, falha))).toEqual([0, 1, 2]);
        expect(criarMotor(1).calcularRuido(NORMAL, sucesso)).toBe(0);
        expect(criarMotor(1, PASSOS_FURTIVOS).calcularRuido(NORMAL, falha)).toBe(0);
        expect(criarMotor(1, PASSOS_FURTIVOS).calcularRuido(NORMAL, { ...falha, dt: 16 })).toBe(1);
    });
});

describe("CalculadorBusca — livro, A Busca e Manobras de Furtividade", () => {
    it("rola 1D100 a mais a cada 3 de Ruído, e a sobra passa adiante", () => {
        expect([0, 2, 7].map(calcularBusca)).toEqual([
            { dados: 1, sobra: 0 }, { dados: 1, sobra: 2 }, { dados: 3, sobra: 1 },
        ]);
    });

    it("cada dado acima da Furtividade é um acerto", () => {
        expect(contarAcertosBusca([40, 41, 90], 40)).toBe(2);
    });

    it("cada acerto tira 4 + Sentidos × 2, como na tabela do Guia", () => {
        expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(calcularPerdaAmeaca))
            .toEqual([4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]);
    });

    it("Observar corta a perda para cima, e o Fôlego corta um acerto para baixo", () => {
        const observada = new CalculadorBusca({ perdaPorAcerto: 15, observada: true });

        expect(new CalculadorBusca({ perdaPorAcerto: 15 }).calcularPerda(2)).toBe(30);
        expect(new CalculadorBusca({ perdaPorAcerto: 15 }).calcularPerda(2, 1)).toBe(22);
        expect(observada.calcularPerdaAcerto()).toBe(8);
        expect(observada.calcularPerda(1, 3)).toBe(4);
    });
});

describe("Furtividade e Ruído durante a cena", () => {
    it("esconder-se soma até 100 e gasta a reserva", () => {
        expect(esconderAgente({ furtividade: 95, reserva: 2, rolados: [8] }))
            .toEqual({ furtividade: 100, reserva: 1 });
    });

    it("quem chega a 0 é encontrado", () => {
        expect(perderFurtividade(10, 9)).toEqual({ furtividade: 1, encontrado: false });
        expect(perderFurtividade(10, 15)).toEqual({ furtividade: 0, encontrado: true });
    });

    it("Puxar para a Sombra passa até 10", () => {
        expect(passarFurtividade({ de: 50, para: 20, pontos: 30 })).toEqual({ de: 40, para: 30 });
        expect(passarFurtividade({ de: 50, para: 96, pontos: 10 })).toEqual({ de: 46, para: 100 });
    });

    it("Distrair tira 2 de Ruído e a Isca tira 3, com o preço de cada uma", () => {
        const { DISTRAIR, ISCA } = ManobraFurtivaEnum;

        expect(reduzirRuido(6, [DISTRAIR, ISCA])).toBe(1);
        expect(reduzirRuido(2, [ISCA])).toBe(0);
        expect([contarAcertosManobra(ISCA, true), contarAcertosManobra(DISTRAIR, true),
            contarAcertosManobra(DISTRAIR)]).toEqual([1, 0, 1]);
    });
});
