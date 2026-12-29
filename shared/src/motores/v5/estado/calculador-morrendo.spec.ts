import { describe, expect, it } from "vitest";

import { GrauLesaoEnum } from "../enums";
import { CalculadorMorrendo, type Queda } from "./calculador-morrendo";

const { LEVE, GRAVE, MORTAL } = GrauLesaoEnum;

/** A DT dos três primeiros turnos. */
function listarDts(queda: Queda): number[] {
    const motor = new CalculadorMorrendo(queda);

    return [1, 2, 3].map((turno) => motor.calcularDt(turno));
}

describe("CalculadorMorrendo — livro, Zerando a Vida e Morrendo", () => {
    it.each([
        [null, [5, 10, 15]], [LEVE, [10, 15, 20]], [GRAVE, [15, 20, 25]], [MORTAL, [20, 25, 30]],
    ])("com a lesão %s, a DT segue a tabela do livro", (lesao, dts) => {
        expect(listarDts({ lesao })).toEqual(dts);
    });

    it("quem cai de novo na mesma cena parte de onde parou, mais a lesão nova", () => {
        expect(new CalculadorMorrendo({ proximaDt: 25 }).calcularDtInicial()).toBe(25);
        expect(new CalculadorMorrendo({ proximaDt: 25, lesao: LEVE }).calcularDtInicial()).toBe(30);
    });

    it("falhar mata, mesmo com um crítico; alcançar a DT com um crítico acorda", () => {
        const motor = new CalculadorMorrendo({ lesao: GRAVE });

        expect(motor.avaliarTeste(1, { total: 15, critico: false })).toBe("RESISTE");
        expect(motor.avaliarTeste(1, { total: 15, critico: true })).toBe("ACORDA");
        expect(motor.avaliarTeste(1, { total: 14, critico: true })).toBe("MORRE");
        expect(motor.avaliarTeste(2, { total: 19, critico: false })).toBe("MORRE");
    });
});
