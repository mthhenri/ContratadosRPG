import { describe, expect, it } from "vitest";

import { ATRIBUTOS, NOME_ATRIBUTO } from "../atributos";
import { AtributoEnum, MaestriaEnum } from "../enums";
import { criarAtributos } from "../_livro/atributos";
import { lerSecao, limparTexto } from "../_livro/livro";
import { MAESTRIAS } from "./maestrias.dados";
import { validarMaestria } from "./maestrias";

describe("maestrias — livro, Maestrias", () => {
    it("são as três do livro em cada atributo", () => {
        const doLivro = new Map<string, string[]>();
        let atual: string[] = [];
        for (const linha of lerSecao("Maestrias")) {
            if (linha.startsWith("#### ")) doLivro.set(linha.slice(5), atual = []);
            else if (/^\*\*[^*]+\*\*$/.test(linha)) atual.push(limparTexto(linha));
        }
        for (const atributo of ATRIBUTOS) {
            const doMotor = Object.values(MAESTRIAS).filter((item) => item.atributo === atributo);
            expect(doMotor.map(({ nome }) => nome)).toEqual(doLivro.get(NOME_ATRIBUTO[atributo]));
            expect(doMotor).toHaveLength(3);
        }
    });

    it("pede 6 no atributo", () => {
        const validar = (valor: number) => validarMaestria({
            maestria: MaestriaEnum.CASCA_GROSSA,
            atributos: criarAtributos({ [AtributoEnum.VIGOR]: valor }),
        });
        expect(validar(6)).toEqual([]);
        expect(validar(5)).toHaveLength(1);
    });
});
