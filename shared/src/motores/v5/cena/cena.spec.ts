import { describe, expect, it } from "vitest";
import { CenaTipoEnum } from "../../../enums";
import { cenaTemIniciativa } from "./cena";

/** Fonte: docs/core/sistema-v5.0.0.md, "Cena de Resistência": "corre em rodadas, com iniciativa". */
describe("cenaTemIniciativa", () => {
    it("só a Investigação não tem ordem de turnos", () => {
        expect(Object.values(CenaTipoEnum).filter((tipo) => !cenaTemIniciativa(tipo)))
            .toEqual([CenaTipoEnum.INVESTIGACAO]);
    });
});
