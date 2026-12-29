import { describe, expect, it } from "vitest";

import { GrauLesaoEnum, HabilidadeEnum, ItemEnum } from "../enums";
import { CalculadorFicha } from "../ficha";
import type {
    AgenteEscolhasDto as Escolhas, AgenteEstadoDto as Estado,
} from "../gravacao/gravacao.dtos";
import { criarFichaVazia, LeitorFicha } from "../preparador";
import { AplicadorGolpe } from "./aplicador-golpe";

/** Um agente de Nível 0, que tem 20 de Vida máxima, com 10 de Vida. */
function criarMotor(
    estado: Partial<Estado> = {}, escolhas: Partial<Escolhas> = {},
): AplicadorGolpe {
    const vazia = criarFichaVazia("Agente");
    const ficha = {
        ...vazia,
        escolhas: { ...vazia.escolhas, ...escolhas },
        estado: { ...vazia.estado, vidaAtual: 10, ...estado },
    };
    const calculado = new CalculadorFicha(new LeitorFicha(ficha).montarAgente()).calcular();

    return new AplicadorGolpe(ficha.estado, calculado);
}

const CARAPACA = {
    habilidades: [{ id: "h", habilidade: HabilidadeEnum.CARAPACA_EXCESSIVA }],
    atributos: { ...criarFichaVazia("x").escolhas.atributos, VIGOR: 2 },
};

describe("aplicarDano — livro, Lesões e Outros Itens Medicinais", () => {
    it("a Vida extra sai antes, e o resto sai da Vida", () => {
        expect(criarMotor({ vidaExtra: 3 }).aplicarDano(5)).toMatchObject({
            daVidaExtra: 3, vidaDepois: 8, anestesiado: false,
            mudancas: [
                { parte: "estado.vidaExtra", diferenca: -3 },
                { parte: "estado.vidaAtual", diferenca: -2 },
            ],
        });
    });

    it("o golpe que passa da Vida pode causar lesão, e a Vida para em 0", () => {
        const { lesao, vidaDepois } = criarMotor().aplicarDano(500);

        expect(vidaDepois).toBe(0);
        expect(lesao).toBe(GrauLesaoEnum.MORTAL);
    });

    it("um golpe todo segurado não muda nada", () => {
        expect(criarMotor().aplicarDano(0).mudancas).toEqual([]);
    });

    it("com a Anestesia, o dano espera e não causa lesão", () => {
        const motor = criarMotor({ itensAtivos: [{ id: "a", item: ItemEnum.ANESTESIA }] });

        expect(motor.aplicarDano(500)).toEqual({
            daVidaExtra: 0, anestesiado: true, lesao: null, vidaDepois: 10,
            mudancas: [{
                tipo: "SOMAR", parte: "estado.itensAtivos", id: "a", campo: "dano",
                diferenca: 500,
            }],
        });
    });
});

describe("aplicarCura — livro, Experimento Bestial", () => {
    it("sem a Carapaça Excessiva, o que passa da máxima se perde", () => {
        const { mudancas, vidaExtra } = criarMotor().aplicarCura(500);

        expect(mudancas).toHaveLength(1);
        expect(vidaExtra).toBe(0);
    });

    it("com ela, vira Vida extra até Vigor × 5, contando a que já tem", () => {
        expect(criarMotor({}, CARAPACA).aplicarCura(500).vidaExtra).toBe(10);
        expect(criarMotor({ vidaExtra: 7 }, CARAPACA).aplicarCura(500).vidaExtra).toBe(3);
    });
});
