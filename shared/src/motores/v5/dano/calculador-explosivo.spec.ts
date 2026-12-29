import { describe, expect, it } from "vitest";

import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { escreverFormula } from "../comum";
import { AlcanceEnum, CondicaoEnum, ItemEnum, ModificacaoEnum } from "../enums";
import type { ItemAgente, Modificacoes } from "../equipamento";
import { CalculadorExplosivo } from "./calculador-explosivo";

/** Um explosivo com estas modificações. */
function criarExplosivo(
    item: ItemEnum, modificacoes: Modificacoes = {}, extra: Partial<ItemAgente> = {},
): CalculadorExplosivo {
    return new CalculadorExplosivo(criarItem(item, { modificacoes, ...extra }));
}

describe("CalculadorExplosivo — livro, Explosivos", () => {
    const { CURTO, MEDIO } = AlcanceEnum;

    it.each([
        ["Granada de Mão", ItemEnum.GRANADA_DE_MAO, MEDIO],
        ["Granada de Fragmentação", ItemEnum.GRANADA_DE_FRAGMENTACAO, MEDIO],
        ["Granada de Impacto", ItemEnum.GRANADA_DE_IMPACTO, MEDIO],
        ["Molotov", ItemEnum.MOLOTOV, CURTO],
        ["Granada de Fumaça", ItemEnum.GRANADA_DE_FUMACA, MEDIO],
    ])("%s tem o dano, o alcance e o raio da tabela", (nome, item, alcance) => {
        const [tabela] = lerTabelas(lerSecao("Explosivos"));
        const linha = tabela.find(([titulo]) => titulo === nome)!;
        const { dano, ...resto } = criarExplosivo(item).calcular();

        expect(dano ? escreverFormula(dano.formula) : "—").toBe(linha[5].split(" ")[0]);
        expect(`${resto.raio} m`).toBe(linha[4]);
        expect(resto.alcance).toBe(alcance);
    });

    it("Potente soma um dado da base, e Detonante, metade do máximo", () => {
        const texto = lerTexto("Explosivos");

        expect(texto).toContain("Fragmentação: +1D12");
        expect(texto).toContain("Fragmentação: +18");

        const { dano } = criarExplosivo(
            ItemEnum.GRANADA_DE_FRAGMENTACAO, { POTENTE: 1, DETONANTE: 1 },
        ).calcular();

        expect(escreverFormula(dano!.formula)).toBe("4D12 + 18");
    });

    it("a Aerodinâmica sobe um nível só, e cada empilhamento a mais dá +2 no teste", () => {
        const { alcance, teste } = criarExplosivo(ItemEnum.MOLOTOV, { AERODINAMICA: 3 }).calcular();

        expect(alcance).toBe(MEDIO);
        expect(teste.valor).toEqual([{ origem: "Aerodinâmica", valor: 4 }]);
    });

    it("a Adesiva soma com o −2 da Granada de Impacto, e a Estabilizada dá 1 m cada", () => {
        const pronto = criarExplosivo(
            ItemEnum.GRANADA_DE_IMPACTO, { ADESIVA: 2, ESTABILIZADA: 3 },
        ).calcular();

        expect(pronto).toMatchObject({ dadosReacaoAlvo: -4, raio: 6 });
    });

    it("a Persistente só aumenta a área de quem deixa uma", () => {
        const contarTurnos = (item: ItemEnum) =>
            criarExplosivo(item, { PERSISTENTE: 2 }).calcular().turnosArea;

        expect(contarTurnos(ItemEnum.MOLOTOV)).toBe(4);
        expect(contarTurnos(ItemEnum.GRANADA_DE_FUMACA)).toBe(5);
        expect(contarTurnos(ItemEnum.GRANADA_DE_MAO)).toBe(0);
    });

    it("o Posicionável detona a 30 m, mais 5 por empilhamento extra", () => {
        const { POSICIONAVEL } = ModificacaoEnum;
        const instalar = (extra: Partial<ItemAgente>) =>
            criarExplosivo(ItemEnum.GRANADA_DE_MAO, { POSICIONAVEL: 3 }, extra).calcular();

        expect(instalar({})).toMatchObject({ metrosDetonacao: 40, bonusDtPerceber: 5 });
        expect(instalar({ sobrecarregada: POSICIONAVEL }))
            .toMatchObject({ metrosDetonacao: 50, bonusDtPerceber: 10 });
    });

    it("a Fumaça não aplica condição de dano, mas pode atordoar", () => {
        const condicoes = criarExplosivo(
            ItemEnum.GRANADA_DE_FUMACA, { CAUSTICA: 2, ATORDOAMENTO: 2 },
        ).listarCondicoes(20);

        expect(condicoes).toEqual([{
            condicao: CondicaoEnum.ATORDOADO, origem: "Atordoamento", dt: 22,
            dadoPorAcumulo: null, turnos: 1,
        }]);
    });

    it("recusa o que não é um explosivo", () => {
        expect(() => criarExplosivo(ItemEnum.PISTOLA)).toThrow("Pistola não é um explosivo.");
    });
});

describe("a Bazuca — livro, Exóticos", () => {
    it("o Míssil leva as miras dela e continua sem alcance", () => {
        expect(lerTexto("Exóticos")).toContain("aceita só Mira Laser, Mira Dot, Alcance e Tática");

        const bazuca = criarItem(ItemEnum.BAZUCA, {
            modificacoes: { MIRA_LASER: 1, MIRA_DOT: 2, ALCANCE: 2 },
        });

        const pronto = new CalculadorExplosivo(criarItem(ItemEnum.MISSIL), bazuca).calcular();

        expect(pronto.teste.dados).toEqual([{ origem: "Mira Laser", valor: 1 }]);
        expect(pronto.teste.valor).toEqual([{ origem: "Mira Dot", valor: 4 }]);
        expect(pronto).toMatchObject({ alcance: null, raio: 7 });
    });
});
