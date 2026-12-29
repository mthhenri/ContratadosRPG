import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { BaseAgente } from "../comum";
import { NumeroAgenteEnum, PesoCenaEnum } from "../enums";
import {
    CalculadorSanidade, type EfeitoSanidade, type EntradaSanidade, type MarcaSanidade,
} from "./calculador-sanidade";

const { DEVASTADORA, INCONCEBIVEL, TRAUMATICA } = PesoCenaEnum;

/** Um Medo com o gatilho presente. */
function criarMedo(peso: PesoCenaEnum, extra: Partial<MarcaSanidade> = {}): MarcaSanidade {
    return { id: peso, tipo: "MEDO", gatilho: "água escura", peso, presente: true, ...extra };
}

const calcular = (
    marcas: readonly MarcaSanidade[], extra?: Partial<EntradaSanidade>,
): EfeitoSanidade => new CalculadorSanidade({ marcas, ...extra }).calcularEfeito();

describe("calcularEfeito — livro, Medo, Trauma e Vários Gatilhos", () => {
    const tres = [criarMedo(TRAUMATICA), criarMedo(DEVASTADORA), criarMedo(TRAUMATICA)];

    it("um gatilho tira 1 dado; dois ou mais tiram 2, com o maior corte só", () => {
        expect(calcular([criarMedo(TRAUMATICA)])).toEqual({ dados: -1, corte: 1 });
        expect(calcular(tres)).toEqual({ dados: -2, corte: 2 });
    });

    it("longe do gatilho, não tira nada", () => {
        expect(calcular([criarMedo(INCONCEBIVEL, { presente: false })]))
            .toEqual({ dados: 0, corte: 0 });
    });

    it("o Experimento perde 1 dado a mais, com o corte normal", () => {
        expect(calcular([criarMedo(TRAUMATICA)], { ehExperimento: true }))
            .toEqual({ dados: -2, corte: 1 });
        expect(calcular(tres, { ehExperimento: true })).toEqual({ dados: -3, corte: 2 });
    });

    it("a Fobia da Cicatriz é um gatilho sem corte, e não pesa a mais no Experimento", () => {
        expect(calcular([], { fobiaPresente: true, ehExperimento: true }))
            .toEqual({ dados: -1, corte: 0 });
    });

    it("o tratamento tira o corte, e os remédios, só a parte deles", () => {
        expect(calcular([criarMedo(DEVASTADORA, { tipo: "TRAUMA", tratado: true })]))
            .toEqual({ dados: -1, corte: 0 });
        expect(calcular([criarMedo(DEVASTADORA, { suprimido: "DADO" })]))
            .toEqual({ dados: 0, corte: 2 });
        expect(calcular([criarMedo(DEVASTADORA, { suprimido: "TUDO" })]))
            .toEqual({ dados: 0, corte: 0 });
    });
});

describe("Traumas — livro, Trauma e Subclasse: Experimentos", () => {
    const limitar = (vontade: number, ehExperimento: boolean, bonus = 0): number => {
        const agente = new BaseAgente(0, criarAtributos({ VONTADE: vontade }), {
            bonus: [{ numero: NumeroAgenteEnum.LIMITE_TRAUMAS, origem: "Bônus", valor: bonus }],
        });

        return new CalculadorSanidade({ marcas: [], ehExperimento })
            .calcularLimiteTraumas(agente).total;
    };

    it("o limite é Vontade + 1, ou Vontade − 1 no Experimento, e nunca negativo", () => {
        expect([limitar(4, false), limitar(4, true), limitar(-1, true)]).toEqual([5, 3, 0]);
        expect(limitar(4, false, 2)).toBe(7);
    });

    it("só o Trauma não tratado conta para o limite", () => {
        const marcas = [
            criarMedo(TRAUMATICA),
            criarMedo(TRAUMATICA, { tipo: "TRAUMA" }),
            criarMedo(TRAUMATICA, { tipo: "TRAUMA", tratado: true }),
        ];

        expect(new CalculadorSanidade({ marcas }).contarTraumas()).toBe(1);
    });
});
