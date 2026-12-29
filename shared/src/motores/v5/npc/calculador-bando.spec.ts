import { describe, expect, it } from "vitest";

import { CategoriaNpcEnum } from "../enums";
import { CalculadorBando } from "./calculador-bando";

/** O Bando do exemplo do Guia: oito Operativos de Nível 7. */
function criarMotor(membros = 8): CalculadorBando {
    return new CalculadorBando({
        membros, membro: { categoria: CategoriaNpcEnum.OPERATIVO, nivel: 7 },
    });
}

describe("CalculadorBando — Guia, Bando", () => {
    it("tem a Vida de um vezes os membros: 8 × 85 = 680", () => {
        expect(criarMotor().calcularVida()).toBe(680);
    });

    it("segue o exemplo: 120 de dano deixam 7 de pé, e a granada de 40 em três deixa 6", () => {
        const motor = criarMotor();

        const depoisTiro = motor.sofrerDano(680, 120);
        const depoisGranada = motor.sofrerDano(depoisTiro, 40, 3);

        expect([depoisTiro, motor.contarAtaques(depoisTiro)]).toEqual([560, 7]);
        expect([depoisGranada, motor.contarDePe(depoisGranada)]).toEqual([440, 6]);
    });

    it("segue as marcas da ficha: 680 a 596, 595 a 511, 510 a 426 e 425 a 341", () => {
        expect(criarMotor().listarDegraus().slice(0, 4)).toEqual([
            { dePe: 8, maxima: 680, minima: 596 }, { dePe: 7, maxima: 595, minima: 511 },
            { dePe: 6, maxima: 510, minima: 426 }, { dePe: 5, maxima: 425, minima: 341 },
        ]);

        for (const { dePe, maxima, minima } of criarMotor().listarDegraus()) {
            expect([maxima, minima].map((vida) => criarMotor().contarDePe(vida)))
                .toEqual([dePe, dePe]);
        }
    });

    it("quebra quando metade cai: com 340, restam 4", () => {
        expect(criarMotor().quebrou(341)).toBe(false);
        expect(criarMotor().quebrou(340)).toBe(true);

        // De 5, metade são 2,5: quebra quando o terceiro cai.
        expect([3 * 85, 2 * 85].map((vida) => criarMotor(5).quebrou(vida))).toEqual([false, true]);
    });

    it("a área não pega quem já caiu, e a Vida não fica negativa", () => {
        // Dois de pé: 170 − 40 × 2.
        expect(criarMotor().sofrerDano(170, 40, 5)).toBe(90);
        expect(criarMotor().sofrerDano(50, 120)).toBe(0);
        expect(criarMotor().contarDePe(0)).toBe(0);
    });
});
