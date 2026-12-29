import { describe, expect, it } from "vitest";

import {
    FuncaoBaseEnum, LimiteCreditoEnum, ModuloFragmentoEnum, NumeroAgenteEnum, PatenteEnum,
    SigiloApoioEnum, SituacaoNovoAgenteEnum, TipoMissaoEnum,
} from "../enums";
import { CalculadorAposentadoria, conferirAposentadoria } from "./calculador-aposentadoria";
import { CalculadorCarreira } from "./calculador-carreira";
import {
    calcularBonusInicial, calcularDinheiroInicial, CalculadorNovoAgente, obterDegrauHeranca,
} from "./calculador-novo-agente";
import { calcularBonusAnalista, calcularPrecoComFuncao, obterEfeitoFuncao } from "./funcao-base";
import { calcularDadosLegado, calcularEnergiaBrasas, listarBonusLegado } from "./legados";

const { AGENTE, FORCA_TAREFA, LIDER_OPERACIONAL, OPERADOR, VETERANO } = PatenteEnum;

describe("CalculadorCarreira — livro, Recompensas", () => {
    const forcaTarefa = new CalculadorCarreira(FORCA_TAREFA);

    it("a Campanha de 3 dias do livro paga D$ 10.800 e 3 de Prestígio", () => {
        const campanha = { tipo: TipoMissaoEnum.CAMPANHA, diasPagos: 3 };

        expect(forcaTarefa.calcularRecompensa({ ...campanha, cumprida: true }))
            .toEqual({ salario: 10800, prestigio: 3 });
        expect(forcaTarefa.calcularRecompensa({ ...campanha, cumprida: false }))
            .toEqual({ salario: 10800, prestigio: 0 });
    });

    it("cair de 23 para 19 dá uma segunda chance, uma vez só", () => {
        expect(forcaTarefa.avaliarQueda(19))
            .toEqual({ patente: FORCA_TAREFA, segundaChance: true });
        expect(forcaTarefa.avaliarQueda(19, true))
            .toEqual({ patente: VETERANO, segundaChance: false });
    });

    it("o pedido usa o dinheiro primeiro e deixa dívida até 1 salário", () => {
        const operador = new CalculadorCarreira(OPERADOR);
        const { RESTRITO, SECRETO } = SigiloApoioEnum;

        expect(operador.avaliarPedido({ sigilo: RESTRITO, dinheiro: 100 }))
            .toEqual({ aceito: true, pago: 100, divida: 150 });
        expect(operador.avaliarPedido({ sigilo: RESTRITO, dinheiro: 0, divida: 1400 }))
            .toEqual({ aceito: false, motivo: "DIVIDA" });
        expect(operador.avaliarPedido({ sigilo: SECRETO, dinheiro: 9000 }))
            .toEqual({ aceito: false, motivo: "PATENTE" });
    });

    it("quem paga na hora é atendido, mesmo com uma dívida antiga", () => {
        const pedido = { sigilo: SigiloApoioEnum.PUBLICO, dinheiro: 100, divida: 5000 };

        expect(new CalculadorCarreira(AGENTE).avaliarPedido(pedido))
            .toEqual({ aceito: true, pago: 100, divida: 5000 });
    });

    it("o Limite de Crédito cobre a faixa dele e as de baixo", () => {
        const { ALTO, BAIXO, MEDIO } = LimiteCreditoEnum;
        const operador = new CalculadorCarreira(OPERADOR);

        expect([BAIXO, MEDIO, ALTO].map((faixa) => operador.cobreGasto(faixa)))
            .toEqual([true, true, false]);
    });
});

describe("CalculadorNovoAgente — livro, Iniciando um Novo Agente", () => {
    const { APOSENTADORIA, CONTENCAO, MORTE_OU_INICIO } = SituacaoNovoAgenteEnum;

    function criarMotor(prestigio: number): CalculadorNovoAgente {
        return new CalculadorNovoAgente({ niveis: [4, 4, 5, 7], prestigios: [prestigio] });
    }

    it("níveis 4, 4, 5 e 7 dão o Nível 4, e um esquadrão vazio dá 0", () => {
        expect(criarMotor(28).calcularNivel()).toBe(4);
        expect(new CalculadorNovoAgente({ niveis: [], prestigios: [] }).calcularNivel()).toBe(0);
    });

    it("a média 28 dá os números da tabela do livro", () => {
        const motor = criarMotor(28);

        expect([
            motor.calcularPrestigio(MORTE_OU_INICIO), motor.calcularPrestigio(APOSENTADORIA),
            motor.calcularPrestigio(MORTE_OU_INICIO, true), motor.calcularPrestigio(CONTENCAO),
            motor.calcularPrestigio(CONTENCAO, true),
        ]).toEqual([24, 26, 23, 23, 19]);
    });

    it("com média 0 ou menos, o Experimento começa em −1", () => {
        expect([false, true].map((ehExperimento) =>
            criarMotor(0).calcularPrestigio(MORTE_OU_INICIO, ehExperimento))).toEqual([0, -1]);
    });

    it("o bônus do livro é de D$ 36.000, e o Nível 0 não ganha", () => {
        expect(calcularBonusInicial(7, 24)).toBe(36000);
        expect(calcularBonusInicial(0, 24)).toBe(0);
        expect(calcularDinheiroInicial([1, 2, 3, 4])).toBe(3500);
    });

    it("o degrau da herança segue o Nível de quem carrega", () => {
        expect([0, 6, 7, 14].map((nivel) => obterDegrauHeranca(nivel).degrau))
            .toEqual([1, 1, 2, 3]);
    });
});

describe("CalculadorAposentadoria — livro, Aposentadoria", () => {
    function criarMotor(patente: PatenteEnum): CalculadorAposentadoria {
        return new CalculadorAposentadoria({ patente, prestigio: 20 });
    }

    it("deixa Prestígio × 250, uma função, um treinamento ou um Fragmento", () => {
        expect(criarMotor(VETERANO).calcularDinheiro()).toBe(5000);
        expect([OPERADOR, VETERANO, LIDER_OPERACIONAL].map((patente) => [
            criarMotor(patente).calcularNivelFuncao(),
            criarMotor(patente).obterPontosTreinamento(),
            criarMotor(patente).obterModuloCarne(),
        ])).toEqual([
            [0, 0, ModuloFragmentoEnum.VII],
            [1, 2, ModuloFragmentoEnum.VI],
            [5, 4, ModuloFragmentoEnum.II],
        ]);
    });

    it("para com 3 lesões Mortais ou com mais Traumas que o limite", () => {
        const saude = { mortaisAtivas: 2, traumasSemTratamento: 3, limiteTraumas: 3 };

        expect(conferirAposentadoria(saude)).toEqual({ corpo: false, mente: false });
        expect(conferirAposentadoria({ ...saude, mortaisAtivas: 3, traumasSemTratamento: 4 }))
            .toEqual({ corpo: true, mente: true });
    });

    it("a função da Base segue o nível dela", () => {
        const { FORNECEDOR_ESPECIALIZADO, TECNICO_AVANCADO } = FuncaoBaseEnum;

        expect([0, 1, 5].map((nivel) => obterEfeitoFuncao(TECNICO_AVANCADO, nivel)))
            .toEqual([0, 2, 15]);
        expect(calcularPrecoComFuncao(1000, FORNECEDOR_ESPECIALIZADO, 3)).toBe(700);
        expect(calcularBonusAnalista(5)).toEqual({ teste: 5, ataqueOuReacao: 2 });
    });
});

describe("legados — livro, O que Sobrou da Vontade", () => {
    it("rola os dados de Vontade em D12, no mínimo 1", () => {
        expect([-1, 1, 3, 5, 6].map((vontade) => calcularDadosLegado(vontade).quantidade))
            .toEqual([1, 1, 2, 3, 4]);
        expect(calcularEnergiaBrasas(7)).toBe(9);
    });

    it("cada resultado vira os bônus da ficha dos colegas", () => {
        const { DEFESA, VALOR_INICIATIVA, VALOR_TESTE } = NumeroAgenteEnum;

        expect(listarBonusLegado(3))
            .toEqual([{ origem: "Encarando a Morte", valor: 2, numero: DEFESA }]);
        expect(listarBonusLegado(9).map(({ numero }) => numero))
            .toEqual([VALOR_INICIATIVA, VALOR_TESTE]);
        expect(() => listarBonusLegado(13)).toThrow(RangeError);
    });
});
