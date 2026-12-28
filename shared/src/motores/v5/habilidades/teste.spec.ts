import { describe, expect, it } from "vitest";

import { AtributoEnum, HabilidadeEnum, MaestriaEnum } from "../enums";
import { calcularDuracaoEfeito } from "./duracao";
import { cabeNoAtaque, cabeNoTeste, calcularEfeitosTeste } from "./teste";
import { avaliarUso, podeUsarHabilidade } from "./usos";

const H = HabilidadeEnum;
const { DESTREZA, FORCA, INTELECTO, LUTA, PONTARIA, SENTIDOS, SOCIAL } = AtributoEnum;

describe("calcularEfeitosTeste", () => {
    it("soma os dados e os valores fixos, e a Mente Afiada troca o atributo", () => {
        expect(calcularEfeitosTeste({
            atributo: SENTIDOS,
            usadas: [
                { habilidade: H.MENTE_AFIADA }, { habilidade: H.ECLETICO },
                { habilidade: H.PLANEJAMENTO_TATICO, escolha: "VALOR" },
                { habilidade: H.ESFORCO_EXTRA, pontos: 2 },
            ],
        })).toEqual({
            atributo: INTELECTO,
            dados: [{ origem: "Eclético", valor: 1 }],
            valor: [
                { origem: "Planejamento Tático", valor: 3 }, { origem: "Esforço Extra", valor: 2 },
            ],
        });
        expect(calcularEfeitosTeste({
            atributo: INTELECTO, usadas: [{ habilidade: H.MENTE_AFIADA }],
        })).toEqual({
            atributo: INTELECTO, dados: [{ origem: "Mente Afiada", valor: 1 }], valor: [],
        });
    });

    it("só oferece o que serve ao atributo", () => {
        expect(cabeNoTeste(H.ECLETICO, FORCA)).toBe(false);
        expect(cabeNoTeste(H.ECLETICO, SOCIAL)).toBe(true);
        expect(cabeNoTeste(H.CAMUFLAGEM_RAPIDA, DESTREZA)).toBe(true);
        expect(cabeNoTeste(H.ESFORCO_EXTRA, FORCA)).toBe(true);
        expect(cabeNoTeste(H.GOLPE_CRITICO, FORCA)).toBe(false);
    });
});

describe("cabeNoAtaque", () => {
    const soco = {
        atributo: LUTA, corpoACorpo: true, armaDeFogo: false, akimbo: false, furtivo: false,
        critico: false,
    };
    const pistola = { ...soco, atributo: PONTARIA, corpoACorpo: false, armaDeFogo: true };

    it.each([
        [H.JOGO_DE_CORPO, soco, true], [H.JOGO_DE_CORPO, pistola, false],
        [H.FORCA_BRUTA, soco, true], [H.FORCA_BRUTA, pistola, false],
        [H.PISTOLEIRO, soco, false], [H.PISTOLEIRO, pistola, true],
        [H.RICOCHETE, pistola, true], [H.RICOCHETE, soco, false],
        [H.EMENDAR, soco, false], [H.EMENDAR, { ...soco, critico: true }, true],
        [H.COMBATER_COM_DUAS_ARMAS, { ...pistola, critico: true }, false],
        [H.COMBATER_COM_DUAS_ARMAS, { ...pistola, critico: true, akimbo: true }, true],
        [H.PREDADOR_INVISIVEL, { ...soco, furtivo: true }, true],
        [H.ECLETICO, soco, false],
    ])("%s", (habilidade, contexto, serve) => {
        expect(cabeNoAtaque(habilidade, contexto)).toBe(serve);
    });
});

describe("avaliarUso", () => {
    const base = { gastoTurno: 5, limiteGasto: 7 };

    it("avisa o limite, a repetição no turno e na cena", () => {
        expect(avaliarUso({ ...base, custo: 3, habilidade: H.EVASAO })).toEqual({
            repetidaNoTurno: false, repetidaNaCena: false, excesso: 1,
        });
        expect(avaliarUso({
            ...base, custo: 2, habilidade: H.SACUDIR, uso: { turno: 1, cena: 1 },
        })).toEqual({ repetidaNoTurno: true, repetidaNaCena: true, excesso: 0 });
        expect(avaliarUso({
            ...base, custo: 1, habilidade: H.MIMADO, uso: { turno: 3, cena: 3 },
        })).toMatchObject({ repetidaNoTurno: false, repetidaNaCena: false });
        expect(avaliarUso({ ...base, custo: 6, foraDoLimite: true }).excesso).toBe(0);
    });

    it("a Passiva não se usa, menos a Fúria e o Esforço Extra", () => {
        expect(podeUsarHabilidade(H.TANQUE)).toBe(false);
        expect(podeUsarHabilidade(H.MUSCULATURA_DE_IMPACTO)).toBe(true);
        expect(podeUsarHabilidade(H.ESFORCO_EXTRA)).toBe(true);
    });
});

describe("calcularDuracaoEfeito", () => {
    const atributos = Object.fromEntries(
        Object.values(AtributoEnum).map((atributo) => [atributo, 3]),
    ) as Record<AtributoEnum, number>;
    const autor = { nivel: 5, atributos };

    it.each([
        [H.EXOESQUELETO, { turnos: 3, cansado: 1 }],
        [H.RESISTIR_A_DOR, { turnos: 3, cansado: 0 }],
        [H.REFORCO, { turnos: null, cansado: 0 }],
        [H.RECUAR, { turnos: 1, cansado: 0 }],
        [H.INSPIRADOR_NATO, { turnos: 1, cansado: 0 }],
        [MaestriaEnum.CURATIVO_REFORCADO, { turnos: 1, cansado: 0 }],
    ])("%s", (efeito, esperado) => {
        expect(calcularDuracaoEfeito({ autor, efeito })).toEqual(esperado);
    });
});
