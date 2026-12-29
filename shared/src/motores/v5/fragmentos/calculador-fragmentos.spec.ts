import { describe, expect, it } from "vitest";

import { criarItem } from "../_livro/itens";
import { lerTexto } from "../_livro/livro";
import { ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, UsoFragmentoEnum } from "../enums";
import { CalculadorFragmentos } from "./calculador-fragmentos";
import { ConferidorFragmentos } from "./conferidor-fragmentos";
import type { FragmentoAgente } from "./fragmento-agente";

const { VII, V, IV, III, ZERO } = ModuloFragmentoEnum;
const { FORJADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;

const PAR = criarItem(ItemEnum.PISTOLA, { id: "par", modificacoes: { AKIMBO: 1 } });

function criarFragmento(
    modulo: ModuloFragmentoEnum, extra: Partial<FragmentoAgente> = {},
): FragmentoAgente {
    return {
        id: modulo, modulo, doms: [{ molde: MoldeDomEnum.VITALIDADE }], uso: NA_CARNE, ...extra,
    };
}

describe("CalculadorFragmentos — livro, Custo e Usos", () => {
    const calculador = new CalculadorFragmentos({ fragmentos: [], itens: [PAR] });
    const comAnomalia = new CalculadorFragmentos({ fragmentos: [], itens: [PAR], anomalia: true });

    it("na forma natural, custa o do Módulo anterior; solto, o do próprio", () => {
        expect(lerTexto("Custo")).toContain("o VII custa 1; o Módulo Zero custa 18");

        const custar = (modulo: ModuloFragmentoEnum, uso: UsoFragmentoEnum) =>
            calculador.calcularCusto(criarFragmento(modulo, { uso, formaNatural: true }));

        expect(custar(VII, NA_CARNE)).toBe(1);
        expect(custar(ZERO, NA_CARNE)).toBe(18);
        expect(custar(ZERO, SOLTO)).toBe(25);
        expect(custar(ZERO, NO_ESTOJO)).toBe(0);
    });

    it("o Forjado em par custa 50% a mais, e a Anomalia dobra o já arredondado", () => {
        const texto = lerTexto("Usos");

        expect(texto).toContain("Um Módulo IV passa de 7 para 10");
        expect(texto).toContain("no Módulo V, 7 vira 14");

        const noPar = { uso: FORJADO, itemId: "par" };

        expect(calculador.calcularCusto(criarFragmento(IV, noPar))).toBe(10);
        expect(calculador.calcularCusto(criarFragmento(V, noPar))).toBe(7);
        expect(comAnomalia.calcularCusto(criarFragmento(V, noPar))).toBe(14);
    });

    it("metade da Energia máxima já permite a Anomalia Biológica", () => {
        const motor = new CalculadorFragmentos({ fragmentos: [criarFragmento(V)] });

        expect(motor.calcularTotal()).toEqual({
            total: 5, parcelas: [{ origem: "Módulo V", valor: 5 }],
        });
        expect(motor.permiteAnomalia(10)).toBe(true);
        expect(motor.permiteAnomalia(11)).toBe(false);
        expect(calculador.permiteAnomalia(0)).toBe(false);
    });

    it("mais um cabe até o piso, e o que já está com o agente não conta duas vezes", () => {
        const antigo = criarFragmento(V);
        const motor = new CalculadorFragmentos({ fragmentos: [antigo] });
        const energia = { semFragmentos: 16, piso: 4 };

        expect(motor.podeCarregar(criarFragmento(IV), energia)).toBe(true);
        expect(motor.podeCarregar(criarFragmento(III), energia)).toBe(false);
        expect(motor.podeCarregar(criarFragmento(III, { uso: NO_ESTOJO }), energia)).toBe(true);
        expect(motor.podeCarregar({ ...antigo, uso: SOLTO }, { semFragmentos: 9, piso: 4 }))
            .toBe(true);
    });
});

describe("ConferidorFragmentos — livro, Extração e Usos", () => {
    it("junta os problemas dos moldes, do lugar e do item", () => {
        const problemas = new ConferidorFragmentos([
            criarFragmento(III),
            criarFragmento(VII, { uso: NO_ESTOJO }),
            criarFragmento(V, { uso: FORJADO, itemId: "sumiu" }),
            criarFragmento(IV, { uso: FORJADO, itemId: "kit" }),
        ], [criarItem(ItemEnum.ESTOJO_DE_CONTENCAO, { id: "kit" })]).listarProblemas();

        expect(problemas).toEqual([
            "O Módulo III tem 2 moldes.",
            "Há um fragmento guardado sem um Estojo inteiro só para ele.",
            "Há um fragmento acoplado ou forjado sem item.",
            "Estojo de Contenção não pode ser um fragmento Forjado.",
        ]);
    });
});
