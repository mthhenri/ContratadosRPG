import { describe, expect, it } from "vitest";

import { guardarCombinacao, listarCombinacoes, tirarCombinacao } from "./combinacoes";
import { conferirFicha } from "./formato";
import { criarFichaVazia } from "./montar";
import { aplicarMudancas } from "./mudancas";

const COMBO = { id: "c", nome: "Abre e fecha", golpes: [{ id: "g", habilidades: [] }] };
const SALVA = { id: "s", nome: "Subir pela janela", expressao: "{DES}d20 + 3" };

describe("combinações com passos", () => {
    const nascida = criarFichaVazia("Lino");
    // Uma ficha guardada antes dos passos.
    const { combinacoes, ...escolhas } = nascida.escolhas;
    const antiga = {
        ...nascida, escolhas: { ...escolhas, combos: [COMBO], rolagensSalvas: [SALVA] },
    };
    const nova = {
        id: "n", nome: "Socorro",
        passos: [
            { id: "1", tipo: "HABILIDADE", codigo: "PERSONALIDADE" } as const,
            { id: "2", tipo: "TESTE", atributo: "INTELECTO", dt: 15 } as const,
        ],
    };

    it("lê o que foi guardado antes como passos", () => {
        expect(combinacoes).toEqual([]);
        expect(listarCombinacoes(antiga.escolhas)).toEqual([
            {
                id: "c", nome: "Abre e fecha",
                passos: [{ id: "g", tipo: "ATAQUE", habilidades: [] }],
            },
            {
                id: "s", nome: "Subir pela janela",
                passos: [{ id: "s", tipo: "ROLAGEM", expressao: "{DES}d20 + 3" }],
            },
        ]);
    });

    it("na primeira mudança, passa tudo para a lista nova sem perder nada", () => {
        const depois = aplicarMudancas(antiga, guardarCombinacao(antiga.escolhas, nova as never));

        expect(depois.escolhas.combos).toEqual([]);
        expect(depois.escolhas.rolagensSalvas).toEqual([]);
        expect(listarCombinacoes(depois.escolhas).map(({ id }) => id)).toEqual(["c", "s", "n"]);
        expect(conferirFicha(depois)).toBeNull();
    });

    it("tira uma combinação guardada do jeito de antes", () => {
        const depois = aplicarMudancas(antiga, tirarCombinacao(antiga.escolhas, "c"));

        expect(listarCombinacoes(depois.escolhas).map(({ id }) => id)).toEqual(["s"]);
    });
});
