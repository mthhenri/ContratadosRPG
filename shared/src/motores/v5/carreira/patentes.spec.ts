import { describe, expect, it } from "vitest";

import { lerSecao, lerTabelas } from "../_livro/livro";
import { PatenteEnum } from "../enums";
import { obterOrdemPatente, obterPatente, obterPatentePorPrestigio } from "./patentes";
import { PATENTES } from "./patentes.dados";

const { AGENTE, LIDER_OPERACIONAL, OPERADOR, VETERANO } = PatenteEnum;

describe("PATENTES — livro, Patentes e Limite de Modificações", () => {
    const [cabecalho, ...linhas] = lerTabelas(lerSecao("Patentes e Limite de Modificações"))[0];

    it("tem todas as patentes do livro, da mais baixa para a mais alta", () => {
        expect(cabecalho).toEqual([
            "Patente", "Prestígio", "Níveis (aprox.)", "Empilhamentos", "Vagas por item",
        ]);
        expect(PATENTES.map(({ nome }, indice) => `${indice + 1}º ${nome}`))
            .toEqual(linhas.map(([nome]) => nome));
        expect(PATENTES.map(({ patente }) => patente)).toEqual(Object.values(PatenteEnum));
    });

    it("tem os empilhamentos e as vagas do livro", () => {
        expect(PATENTES.map(({ empilhamentos, vagas }) => [String(empilhamentos), String(vagas)]))
            .toEqual(linhas.map((linha) => linha.slice(3)));
    });

    it("cada faixa de Prestígio dá a patente do livro, do primeiro ao último ponto", () => {
        linhas.forEach(([, faixa], indice) => {
            const [primeiro, ultimo = primeiro] = faixa.match(/\d+/g)!.map(Number);

            expect(PATENTES[indice].prestigioMinimo).toBe(primeiro);
            expect(obterPatentePorPrestigio(primeiro)).toBe(PATENTES[indice]);
            expect(obterPatentePorPrestigio(ultimo)).toBe(PATENTES[indice]);
        });
    });
});

describe("PATENTES — livro, Salário e Limite de Crédito", () => {
    const [salarios, creditos] = lerTabelas(lerSecao("Salário e Limite de Crédito"));

    it("tem o salário do livro", () => {
        expect(PATENTES.map(({ nome, salario }) => [nome, `D$ ${salario.toLocaleString("pt-BR")}`]))
            .toEqual(salarios.slice(1).map(([, nome, salario]) => [nome, salario]));
    });

    it("tem o crédito do livro", () => {
        const semAcento = (texto: string): string =>
            texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

        expect(PATENTES.map(({ nome, limiteCredito }) => [limiteCredito, nome]))
            .toEqual(creditos.slice(1).map(([limite, nome]) => [semAcento(limite), nome]));
    });
});

describe("consultas da tabela", () => {
    it("acha a patente pelo código e diz o lugar dela", () => {
        expect(obterPatente(VETERANO)).toMatchObject({ nome: "Veterano", empilhamentos: 2, vagas: 6 });
        expect([AGENTE, OPERADOR, LIDER_OPERACIONAL].map(obterOrdemPatente)).toEqual([0, 1, 7]);
    });

    it("com Prestígio negativo, ainda é Agente", () => {
        expect(obterPatentePorPrestigio(-1).patente).toBe(AGENTE);
    });
});
