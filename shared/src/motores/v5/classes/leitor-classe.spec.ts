import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { lerTexto } from "../_livro/livro";
import { ArquetipoEnum, AtributoEnum, ClasseEnum } from "../enums";
import { NOME_CLASSE } from "./arquetipos.dados";
import { LeitorClasse } from "./leitor-classe";
import { SAUDE_POR_CLASSE } from "./saude-classe.dados";

const { FORCA, INTELECTO, LUTA, MEDICINA, VIGOR, VONTADE } = AtributoEnum;
const { COMBATENTE, EXPERIMENTO_BESTIAL, EXPERIMENTO_HIBRIDO } = ClasseEnum;

const GUERREIRO = new LeitorClasse({ classe: COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO });
const BESTIAL = new LeitorClasse({ classe: EXPERIMENTO_BESTIAL });
const HIBRIDO = new LeitorClasse({ classe: EXPERIMENTO_HIBRIDO });

describe("SAUDE_POR_CLASSE — livro, Vida e Energia de cada classe", () => {
    it.each(Object.values(ClasseEnum))("%s é como o livro escreve", (classe) => {
        const saude = SAUDE_POR_CLASSE[classe];
        const { vidaBase, vidaProgressao, energiaBase, energiaProgressao } = saude;
        const texto = lerTexto(NOME_CLASSE[classe]);

        expect(texto).toContain(
            `VIDA ${vidaBase} + VIG × 3 Por nível: ${vidaProgressao} + VIG ÷ 2`);
        expect(texto).toContain(
            `ENERGIA ${energiaBase} + DES × 2 Por nível: ${energiaProgressao} + DES ÷ 3`);
    });
});

describe("ehExperimento e obterOrigem — livro, Subclasse: Experimentos", () => {
    it("só o Experimento vem de outra classe", () => {
        expect([GUERREIRO.ehExperimento(), GUERREIRO.obterOrigem()]).toEqual([false, COMBATENTE]);
        expect([BESTIAL.ehExperimento(), BESTIAL.obterOrigem()]).toEqual([true, COMBATENTE]);
    });
});

describe("conferirArquetipo — livro, Classes e Arquétipos", () => {
    const conferir = (classe: ClasseEnum, arquetipo?: ArquetipoEnum): readonly string[] =>
        new LeitorClasse({ classe, arquetipo }).conferirArquetipo();

    it("aceita o arquétipo da própria classe e o Experimento sem arquétipo", () => {
        expect(GUERREIRO.conferirArquetipo()).toEqual([]);
        expect(BESTIAL.conferirArquetipo()).toEqual([]);
    });

    it("diz o que está errado nos outros casos", () => {
        expect(conferir(COMBATENTE)).toEqual(["Combatente precisa de um arquétipo."]);
        expect(conferir(COMBATENTE, ArquetipoEnum.ANALISTA))
            .toEqual(["Analista não é da classe Combatente."]);
        expect(conferir(EXPERIMENTO_BESTIAL, ArquetipoEnum.GUERREIRO))
            .toEqual(["Experimento Bestial não tem arquétipo."]);
    });
});

describe("pontos bônus — livro, Atributos Bônus", () => {
    it("lista o que cada ponto aceita", () => {
        expect(GUERREIRO.listarPontosBonus()).toEqual([[LUTA], [FORCA]]);
        expect(new LeitorClasse({ classe: COMBATENTE }).listarPontosBonus()).toEqual([]);
    });

    it("aceita os do arquétipo, na ordem do livro", () => {
        expect(GUERREIRO.conferirPontosBonus([LUTA, FORCA])).toEqual([]);
        expect(GUERREIRO.conferirPontosBonus([LUTA, VIGOR])).toHaveLength(1);
        expect(GUERREIRO.conferirPontosBonus([LUTA])).toHaveLength(1);
    });

    it("um ponto só muda de atributo quando não cabe nos limites da criação", () => {
        const noTeto = criarAtributos({ LUTA: 3 });
        const comVaga = criarAtributos({ LUTA: 1 });

        expect(GUERREIRO.conferirPontosBonus([VONTADE, FORCA], noTeto)).toEqual([]);
        expect(GUERREIRO.conferirPontosBonus([VONTADE, FORCA], comVaga)).toHaveLength(1);
        expect(GUERREIRO.conferirPontosBonus([VONTADE, FORCA])).toHaveLength(1);
    });

    it("o Híbrido escolhe dois atributos diferentes, menos Luta e Pontaria", () => {
        expect(HIBRIDO.conferirPontosBonus([VIGOR, MEDICINA])).toEqual([]);
        expect(HIBRIDO.conferirPontosBonus([VIGOR, LUTA])).toHaveLength(1);
        expect(HIBRIDO.conferirPontosBonus([INTELECTO, INTELECTO]))
            .toEqual(["O Experimento Híbrido escolhe dois atributos diferentes."]);
    });
});
