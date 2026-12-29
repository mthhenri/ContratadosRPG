import { describe, expect, it } from "vitest";

import { JeitoCacaEnum } from "../enums";
import { JEITOS_CACA } from "./caca.dados";
import { CalculadorCaca, obterPassoCriatura, type RodadaCaca } from "./calculador-caca";

const {
    ATRAIDA_PELO_RUIDO, BRINCALHONA, CERCADORA, EMBOSCADORA, ENXAME, FAMINTA, FRENETICA,
    PERSISTENTE,
} = JeitoCacaEnum;

// Com 20 metros, o passo é 4 em toda rodada, e só o Jeito aparece na conta.
function criarMotor(jeito: JeitoCacaEnum, deslocamento = 20): CalculadorCaca {
    return new CalculadorCaca({ jeito, deslocamento });
}

/** Os passos das primeiras rodadas. */
function andar(
    motor: CalculadorCaca, rodadas: number, extras: Partial<RodadaCaca> = {},
): readonly number[] {
    return Array.from({ length: rodadas }, (_, indice) =>
        motor.calcularPasso({ numero: indice + 1, ...extras }));
}

describe("Passo das Criaturas — Guia", () => {
    it("segue a tabela por deslocamento", () => {
        expect([4, 6, 7, 9, 10, 12, 13, 16, 17, 20, 21, 25].map(obterPassoCriatura)).toEqual([
            [1, 1], [1, 1], [1, 2], [1, 2], [2, 3], [2, 3], [3, 4], [3, 4], [4, 4], [4, 4], [5, 5],
            [5, 5],
        ]);
    });

    it("alterna entre as rodadas ímpares e as pares", () => {
        expect(andar(criarMotor(PERSISTENTE, 12), 4)).toEqual([2, 3, 2, 3]);
    });
});

describe("Jeito de Caçar — Guia", () => {
    it("a Frenética começa em passo − 1 e acelera até passo + 2", () => {
        expect(andar(criarMotor(FRENETICA), 6)).toEqual([3, 4, 5, 6, 6, 6]);
        expect(andar(criarMotor(FRENETICA, 6), 1)).toEqual([0]);
    });

    it("a Faminta anda passo + 1 e para depois de derrubar alguém", () => {
        const motor = criarMotor(FAMINTA);

        expect(motor.calcularPasso({ numero: 2 })).toBe(5);
        expect(motor.calcularPasso({ numero: 3, parada: true })).toBe(0);
    });

    it("a Emboscadora rola 1D6: some com 1 ou 2 e salta com 6", () => {
        const passos = [1, 2, 3, 4, 5, 6]
            .map((dado) => criarMotor(EMBOSCADORA).calcularPasso({ numero: 1, dado }));

        expect(passos).toEqual([0, 0, 4, 4, 4, 6]);
    });

    it("a Brincalhona espera uma rodada, salta na segunda e depois anda o passo", () => {
        expect(andar(criarMotor(BRINCALHONA), 4)).toEqual([0, 6, 4, 4]);
    });

    it("a Atraída pelo Ruído ganha 1 casa por agente no Desesperado", () => {
        const motor = criarMotor(ATRAIDA_PELO_RUIDO);

        expect(motor.calcularPasso({ numero: 1 })).toBe(3);
        expect(motor.calcularPasso({ numero: 1, desesperados: 3 })).toBe(6);
    });

    it("a Cercadora afasta a saída 1 casa a cada 2 rodadas", () => {
        expect([1, 2, 3, 4].map((rodada) => criarMotor(CERCADORA).contarCasasSaida(rodada)))
            .toEqual([0, 1, 1, 2]);
        expect(criarMotor(ENXAME).contarCasasSaida(4)).toBe(0);
    });

    it("o Enxame também ataca a casa seguinte", () => {
        expect(criarMotor(ENXAME).listarCasasAtacadas(5)).toEqual([5, 6]);
        expect(criarMotor(PERSISTENTE).listarCasasAtacadas(5)).toEqual([5]);
    });

    it("só a Persistente segue o rastro, com 1D100 a mais", () => {
        const comRastro = Object.values(JeitoCacaEnum)
            .filter((jeito) => criarMotor(jeito).contarDadosRastro() > 0);

        expect(comRastro).toEqual([PERSISTENTE]);
    });

    it("sugere o que ela faz ao alcançar", () => {
        const listar = (aoAlcancar: string | null): readonly JeitoCacaEnum[] =>
            Object.values(JeitoCacaEnum)
                .filter((jeito) => JEITOS_CACA[jeito].aoAlcancar === aoAlcancar);

        expect(listar("MATA")).toEqual([PERSISTENTE, FRENETICA, FAMINTA]);
        expect(listar("SOLTA")).toEqual([EMBOSCADORA, BRINCALHONA]);
        expect(listar(null)).toEqual([ATRAIDA_PELO_RUIDO, CERCADORA, ENXAME]);
    });
});
