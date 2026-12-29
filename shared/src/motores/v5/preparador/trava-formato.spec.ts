import { describe, expect, it } from "vitest";

import {
    gravarRetrato, lerRetrato, listarFaltas, retratarFormato,
} from "../_livro/trava-formato";
import type { AtualizadorFicha } from "./atualizador-ficha";
import { inteiro, lista, objeto, opcional, texto, umDe, type Conferencia } from "./conferencia";
import { FICHA_BANDO, FICHA_CRIATURA, FICHA_NPC } from "./formato-ameacas";
import { FICHA } from "./formato-ficha";
import {
    PADRAO_AGENTE, PADRAO_BANDO, PADRAO_CRIATURA, PADRAO_NPC,
} from "./padroes";

// Se um destes testes falhou, uma ficha já guardada deixaria de abrir. Escreva a atualização na
// lista do tipo dela (`atualizacoes-agente.ts` ou `atualizacoes-ameacas.ts`).
//
// Depois dela, ou quando só entrou coisa nova, regrave os retratos, dentro de `shared/`:
//
//     GRAVAR_FORMATO=1 npx vitest run src/motores/v5/preparador/trava-formato.spec.ts

const GRAVAR = process.env["GRAVAR_FORMATO"] === "1";

const TIPOS: readonly (readonly [
    tipo: string, atualizador: AtualizadorFicha, ficha: Conferencia<never>,
    partes: readonly string[],
])[] = [
    ["agente", PADRAO_AGENTE.atualizador, FICHA, ["escolhas", "estado", "textos"]],
    ["criatura", PADRAO_CRIATURA.atualizador, FICHA_CRIATURA, []],
    ["npc", PADRAO_NPC.atualizador, FICHA_NPC, []],
    ["bando", PADRAO_BANDO.atualizador, FICHA_BANDO, ["membro"]],
];

describe.each(TIPOS)("o formato da ficha: %s", (tipo, { formato }, ficha, partes) => {
    const agora = retratarFormato(formato, ficha, partes);

    it("nada saiu sem uma atualização", () => {
        const antes = lerRetrato(tipo);
        const faltas = antes ? listarFaltas(antes, agora) : [];

        // Regravar também não passa por cima do que falta.
        expect(faltas).toEqual([]);

        if (GRAVAR) gravarRetrato(tipo, agora);

        expect(lerRetrato(tipo), "o retrato está atrasado: regrave com GRAVAR_FORMATO=1")
            .toEqual(agora);
    });
});

describe("a trava", () => {
    const ITEM = { id: texto(9), item: umDe(["FACA", "PISTOLA"]), quantidade: inteiro(0, 9) };

    /** O retrato de uma ficha pequena, com uma lista de itens. */
    const retratar = (item: object, formato = 1, extra: object = {}) => retratarFormato(
        formato, objeto({ itens: lista(objeto(item), 9), ...extra }),
    );

    const ANTES = retratar(ITEM);

    it("anota os campos, os códigos e o que o motor não completa", () => {
        expect(ANTES.linhas).toEqual([
            "itens",
            "itens[].id (obrigatório)",
            "itens[].item (obrigatório)",
            "itens[].item = FACA",
            "itens[].item = PISTOLA",
            "itens[].quantidade (obrigatório)",
        ]);
    });

    it("acusa o código e o campo que saíram", () => {
        const { quantidade, ...resto } = ITEM;

        expect(quantidade).toBeDefined();

        expect(listarFaltas(ANTES, retratar({ ...resto, item: umDe(["FACA", "REVOLVER"]) })))
            .toEqual(["itens[].item = PISTOLA: saiu do formato", "itens[].quantidade: saiu do formato"]);
    });

    it("acusa o campo obrigatório novo numa lista que já existia", () => {
        const peso = inteiro(0, 9);

        expect(listarFaltas(ANTES, retratar({ ...ITEM, peso })))
            .toEqual(["itens[].peso: virou obrigatório"]);

        // Opcional, ele pode entrar. Depois, não pode virar obrigatório.
        const comOpcional = retratar({ ...ITEM, peso: opcional(peso) });

        expect(listarFaltas(ANTES, comOpcional)).toEqual([]);
        expect(listarFaltas(comOpcional, retratar({ ...ITEM, peso })))
            .toEqual(["itens[].peso: virou obrigatório"]);
    });

    it("deixa passar o código novo, a lista nova e o campo que deixou de ser obrigatório", () => {
        const item = umDe(["FACA", "PISTOLA", "RIFLE"]);
        const combos = lista(objeto({ id: texto(9) }), 9);
        const agora = retratar({ ...ITEM, item, id: opcional(texto(9)) }, 1, { combos });

        expect(listarFaltas(ANTES, agora)).toEqual([]);
    });

    it("com o número do formato maior, a mudança já tem atualização", () => {
        expect(listarFaltas(ANTES, retratar({ id: texto(9) }, 2))).toEqual([]);
    });
});
