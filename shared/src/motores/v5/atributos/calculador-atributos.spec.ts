import { describe, expect, it } from "vitest";

import {
    AtributoEnum, DesvantagemProteseEnum, GrauLesaoEnum, NumeroAgenteEnum, TipoProteseEnum,
} from "../enums";
import { criarAtributos } from "../_livro/atributos";
import { lerSecao, lerTabelas } from "../_livro/livro";
import { CalculadorAtributos, type EntradaAtributos } from "./calculador-atributos";

const { FORCA, LUTA, VIGOR } = AtributoEnum;

/** Um agente com 1 em tudo e sem lesões, menos no que o teste informar. */
function criarMotor(entrada: Partial<EntradaAtributos> = {}): CalculadorAtributos {
    return new CalculadorAtributos({ pontos: criarAtributos(), lesoes: [], ...entrada });
}

describe("calcularValor — livro, Atributos e Lesões", () => {
    const pontos = criarAtributos({ FORCA: 5 });
    const mortal = { id: "a", atributo: FORCA, grau: GrauLesaoEnum.MORTAL };

    it("é o próprio ponto quando nada mexe nele", () => {
        expect(criarMotor({ pontos }).calcularValor(FORCA))
            .toEqual({ total: 5, parcelas: [{ origem: "Pontos", valor: 5 }] });
    });

    it("perde 2 por lesão Mortal, e só no atributo dela", () => {
        const motor = criarMotor({ pontos, lesoes: [mortal, { ...mortal, id: "b" }] });

        expect(motor.calcularValor(FORCA)).toEqual({
            total: 1,
            parcelas: [
                { origem: "Pontos", valor: 5 },
                { origem: "Lesão Mortal", valor: -2 },
                { origem: "Lesão Mortal", valor: -2 },
            ],
        });
        expect(motor.calcularValor(VIGOR).total).toBe(1);
    });

    it("não muda com a Leve nem com a Grave", () => {
        const lesoes = [
            { ...mortal, grau: GrauLesaoEnum.LEVE },
            { ...mortal, id: "b", grau: GrauLesaoEnum.GRAVE },
        ];

        expect(criarMotor({ pontos, lesoes }).calcularValor(FORCA).total).toBe(5);
    });

    it("só a Conversão devolve os pontos, e a Quebradiça quebrada os tira de novo", () => {
        const calcularForca = (tipo: TipoProteseEnum, quebrada: boolean): number => {
            const desvantagem = DesvantagemProteseEnum.QUEBRADICA;
            const lesoes = [{ ...mortal, protese: { tipo, quebrada, desvantagem } }];

            return criarMotor({ pontos, lesoes }).calcularValor(FORCA).total;
        };

        expect(calcularForca(TipoProteseEnum.REPARO, false)).toBe(3);
        expect(calcularForca(TipoProteseEnum.CONVERSAO, false)).toBe(5);
        expect(calcularForca(TipoProteseEnum.CONVERSAO, true)).toBe(3);
    });

    it("soma o bônus e, por último, o ajuste na mão", () => {
        const alvo = { numero: NumeroAgenteEnum.ATRIBUTO, atributo: FORCA };
        const modificadores = {
            bonus: [{ ...alvo, origem: "Avulso", valor: 1 }],
            ajustes: [{ ...alvo, diferenca: -2 }],
        };

        const conta = criarMotor({ pontos, lesoes: [mortal], modificadores }).calcularValor(FORCA);

        expect(conta.total).toBe(2);
        expect(conta.parcelas.map(({ origem }) => origem))
            .toEqual(["Pontos", "Lesão Mortal", "Avulso", "Ajuste"]);
    });
});

describe("calcularDados — livro, Atributos e Testes", () => {
    it("segue a tabela do livro, do −1 ao 10", () => {
        const [[, ...faixas], [, ...dados]] = lerTabelas(lerSecao("Atributos"))[0];

        // O livro escreve "2–3" para uma faixa e usa o sinal "−" no negativo.
        const lerNumero = (texto: string): number => Number(texto.replace("−", "-"));
        const linhas = faixas.flatMap((faixa, coluna) =>
            faixa.split("–").map((atributo) => [lerNumero(atributo), lerNumero(dados[coluna])]));

        expect(linhas).toHaveLength(12);

        for (const [atributo, esperado] of linhas) {
            const pontos = criarAtributos({ LUTA: atributo });

            expect(criarMotor({ pontos }).calcularDados(LUTA)).toBe(esperado);
        }
    });

    it("usa o atributo já reduzido pela lesão Mortal", () => {
        const pontos = criarAtributos({ LUTA: 4 });
        const lesoes = [{ id: "a", atributo: LUTA, grau: GrauLesaoEnum.MORTAL }];

        expect(criarMotor({ pontos }).calcularDados(LUTA)).toBe(3);
        expect(criarMotor({ pontos, lesoes }).calcularDados(LUTA)).toBe(2);
    });
});

describe("pontos — livro, Atributos, Maestrias e Níveis", () => {
    const origem = { nivel: 0, classe: 2, treinamento: 0, instrutor: 0, temMaestria: false };

    it("conta os pontos distribuídos, sem olhar as lesões", () => {
        const pontos = criarAtributos({ LUTA: 5, VIGOR: 4 });
        const lesoes = [{ id: "a", atributo: LUTA, grau: GrauLesaoEnum.MORTAL }];

        expect(criarMotor({ pontos, lesoes }).contarPontosUsados()).toBe(17);
    });

    it("dá 16 na criação, e a conta não mostra o que deu 0", () => {
        expect(criarMotor().calcularPontosDisponiveis(origem)).toEqual({
            total: 16,
            parcelas: [
                { origem: "1 em cada atributo", valor: 10 },
                { origem: "Pontos livres da criação", valor: 4 },
                { origem: "Classe", valor: 2 },
            ],
        });
    });

    it("soma quem veio antes e os Níveis, e desconta 2 da Maestria", () => {
        const { total, parcelas } = criarMotor().calcularPontosDisponiveis({
            nivel: 20, classe: 2, treinamento: 4, instrutor: 3, temMaestria: true,
        });

        expect(total).toBe(51);
        expect(parcelas.slice(3)).toEqual([
            { origem: "Treinamento", valor: 4 },
            { origem: "Instrutor de Esquadrão", valor: 3 },
            { origem: "Níveis", valor: 30 },
            { origem: "Maestria", valor: -2 },
        ]);
    });

    it("aponta o atributo com mais de 6 pontos", () => {
        const pontos = criarAtributos({ LUTA: 7, VIGOR: 6 });

        expect(criarMotor({ pontos }).listarAcimaTeto()).toEqual([LUTA]);
    });
});
