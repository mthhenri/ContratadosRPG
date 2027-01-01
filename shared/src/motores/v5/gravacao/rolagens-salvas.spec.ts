import { describe, expect, it } from "vitest";

import { compararFichas } from "./comparar";
import { conferirFicha } from "./formato";
import { criarFichaVazia } from "./montar";
import { aplicarMudanca } from "./mudancas";

const PARTE = "escolhas.rolagensSalvas";
const SALVA = { id: "a", nome: "Subir pela janela", expressao: "{DES}d20 + 3" };

describe("combinações salvas", () => {
    // A ficha guardada antes delas não tem o campo.
    const nascida = criarFichaVazia("Lino");
    const { rolagensSalvas, ...escolhas } = nascida.escolhas;
    const antiga = { ...nascida, escolhas };

    it("entram e saem de uma ficha que ainda não tinha o campo", () => {
        const nova = aplicarMudanca(antiga, { tipo: "POR", parte: PARTE, elemento: SALVA });

        expect(rolagensSalvas).toEqual([]);
        expect(nova.escolhas.rolagensSalvas).toEqual([SALVA]);
        expect(conferirFicha(nova)).toBeNull();
        expect(aplicarMudanca(antiga, { tipo: "TIRAR", parte: PARTE, id: "a" })).toBe(antiga);
        expect(compararFichas(antiga, nova)).toEqual([{ tipo: "POR", parte: PARTE, elemento: SALVA }]);
        expect(compararFichas(nova, antiga)).toEqual([{ tipo: "TIRAR", parte: PARTE, id: "a" }]);
    });

    it("pedem nome e fórmula", () => {
        expect(() => aplicarMudanca(antiga, {
            tipo: "POR", parte: PARTE, elemento: { ...SALVA, expressao: "" },
        })).toThrow();
    });
});
