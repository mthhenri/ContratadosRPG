import { describe, expect, it } from "vitest";

import { lerTexto } from "../_livro/livro";
import { ArquetipoEnum, ClasseEnum, HabilidadeEnum, MelhoriaNivelEnum } from "../enums";
import { ConferidorMelhorias, type EscolhaNivel } from "./conferidor-melhorias";
import { LeitorHabilidades } from "./leitor-habilidades";

const H = HabilidadeEnum;

const GUERREIRO = { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO };
const BESTIAL = { classe: ClasseEnum.EXPERIMENTO_BESTIAL };

const LIVRO = lerTexto("Níveis e Melhorias de Agente");

/** Um Guerreiro deste Nível, com estas escolhas. */
function criarConferidor(nivel: number, escolhas: readonly EscolhaNivel[]): ConferidorMelhorias {
    return new ConferidorMelhorias({ ...GUERREIRO, nivel, escolhas });
}

describe("de onde a habilidade é — livro, Níveis e Melhorias de Agente", () => {
    it("o Guerreiro pega do Artilheiro e nunca do Assassino", () => {
        expect(LIVRO).toContain("o Guerreiro pega do Artilheiro");
        expect(LIVRO).toContain("o Combatente nunca pega do Assassino");

        const leitor = new LeitorHabilidades(GUERREIRO);

        expect(leitor.obterCamada(H.RUPTURA)).toBe("PROPRIA");
        expect(leitor.obterCamada(H.GUARDA)).toBe("GERAL");
        expect(leitor.obterCamada(H.RICOCHETE)).toBe("OUTRA");
        expect(leitor.obterCamada(H.INCENTIVO)).toBe("OUTRA");
        expect(leitor.obterCamada(H.GATUNO)).toBeNull();
        expect(leitor.obterCamada(H.DILACERAR)).toBeNull();
    });

    it("o Bestial pega do Guerreiro e nunca do Artificial", () => {
        expect(LIVRO).toContain("o Bestial pega do Guerreiro");
        expect(LIVRO).toContain("o Bestial nunca pega do Artificial");

        const leitor = new LeitorHabilidades(BESTIAL);

        expect(leitor.obterInicial()).toBe(H.MUSCULATURA_DE_IMPACTO);
        expect(leitor.obterCamada(H.DILACERAR)).toBe("PROPRIA");
        expect(leitor.obterCamada(H.RUPTURA)).toBe("PROPRIA");
        expect(leitor.obterCamada(H.COLADO)).toBe("OUTRA");
        expect(leitor.obterCamada(H.PANE)).toBeNull();
    });

    it("a inicial de um arquétipo não é escolhida por ninguém", () => {
        expect(new LeitorHabilidades(GUERREIRO).obterCamada(H.FORCA_BRUTA)).toBeNull();
        expect(new LeitorHabilidades(BESTIAL).obterCamada(H.FORCA_BRUTA)).toBeNull();
    });
});

describe("a melhoria de cada Nível — livro, Trocas", () => {
    it("uma de classe vale duas gerais, e a geral não vale uma de classe", () => {
        expect(LIVRO).toContain("pode ser trocada por 2 habilidades gerais");
        expect(LIVRO).toContain("Nenhuma troca vale no sentido contrário");

        const [, nivel1, nivel2] = criarConferidor(2, [
            { nivel: 1, habilidades: [H.GUARDA, H.FINTAR] },
            { nivel: 2, habilidades: [H.RUPTURA] },
        ]).listarNiveis();

        expect(nivel1.situacao).toBe("FECHADA");
        expect(nivel2.situacao).toBe("SOBRA");
    });

    it("diz quantas faltam e de onde podem vir", () => {
        const [inicial] = criarConferidor(0, [{ nivel: 0, habilidades: [H.GUARDA] }])
            .listarNiveis();

        expect(inicial).toEqual({
            nivel: 0, melhoria: MelhoriaNivelEnum.INICIAL, situacao: "FALTA",
            cabem: ["PROPRIA", "GERAL"], faltam: 2,
        });
    });

    it("a Fortificação trocada deixa de contar", () => {
        expect(criarConferidor(14, []).contarFortificacoes()).toBe(2);

        const trocou = [{ nivel: 7, habilidades: [H.RUPTURA] }];

        expect(criarConferidor(14, trocou).contarFortificacoes()).toBe(1);
    });

    it("uma nova entra primeiro onde ela falta sem troca", () => {
        // O Nível 1 aceita uma geral como troca, mas o 2 a pede.
        const comInicial = [{ nivel: 0, habilidades: [H.RUPTURA, H.COURO_GROSSO] }];

        expect(criarConferidor(2, comInicial).escolherNivel(H.GUARDA)).toBe(2);
        expect(criarConferidor(1, comInicial).escolherNivel(H.GUARDA)).toBe(1);
        expect(criarConferidor(2, comInicial).escolherNivel(H.GATUNO)).toBeNull();
    });
});
