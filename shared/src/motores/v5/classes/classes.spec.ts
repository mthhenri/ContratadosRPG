import { describe, expect, it } from "vitest";

import { NOME_ATRIBUTO } from "../atributos";
import { ArquetipoEnum, AtributoEnum, ClasseEnum } from "../enums";
import { lerTexto } from "../_livro/livro";
import { ARQUETIPOS, NOME_CLASSE } from "./arquetipos.dados";
import { obterBonusAtributo, type FormacaoDto } from "./classes";
import { LeitorClasse } from "./leitor-classe";

const { DESTREZA, FORCA, INTELECTO, LUTA, MEDICINA, PONTARIA, VIGOR } = AtributoEnum;

function escreverBonus(formacao: FormacaoDto): string {
    return obterBonusAtributo(formacao).map((aceitos) => (aceitos.length > 2
        ? "+1 à escolha (exceto Luta ou Pontaria)"
        : `+1 em ${aceitos.map((atributo) => NOME_ATRIBUTO[atributo]).join(" ou ")}`)).join(", ");
}

describe("formações — livro, Classes e Arquétipos", () => {
    it.each(Object.values(ArquetipoEnum))("%s tem a classe e os bônus do livro", (arquetipo) => {
        const { nome, classe } = ARQUETIPOS[arquetipo];
        expect(lerTexto(nome)).toContain(`ATRIBUTOS BÔNUS ${escreverBonus({ classe, arquetipo })} `);
        expect(lerTexto(NOME_CLASSE[classe])).toContain(`##### ${nome} `);
    });

    it("os Experimentos têm a classe de origem e os bônus do livro", () => {
        for (const classe of [ClasseEnum.EXPERIMENTO_BESTIAL, ClasseEnum.EXPERIMENTO_ARTIFICIAL]) {
            const texto = lerTexto(NOME_CLASSE[classe]);
            const origem = NOME_CLASSE[new LeitorClasse({ classe }).obterOrigem()];
            expect(texto).toContain(`Classe de origem: ${origem} `);
            expect(texto).toContain(escreverBonus({ classe }));
        }
        expect(lerTexto("Experimento Híbrido"))
            .toContain("+1 em dois atributos à escolha, exceto Luta e Pontaria");
    });

    it("recusa arquétipo de outra classe, Experimento com arquétipo e classe sem arquétipo", () => {
        const { COMBATENTE, EXPERIMENTO_BESTIAL } = ClasseEnum;
        const { GUERREIRO, ANALISTA } = ArquetipoEnum;
        const conferir = (formacao: FormacaoDto): readonly string[] =>
            new LeitorClasse(formacao).conferirArquetipo();
        expect(conferir({ classe: COMBATENTE, arquetipo: GUERREIRO })).toEqual([]);
        expect(conferir({ classe: EXPERIMENTO_BESTIAL })).toEqual([]);
        expect(conferir({ classe: COMBATENTE, arquetipo: ANALISTA })).toHaveLength(1);
        expect(conferir({ classe: COMBATENTE })).toHaveLength(1);
        expect(conferir({ classe: EXPERIMENTO_BESTIAL, arquetipo: GUERREIRO }))
            .toHaveLength(1);
    });

    it("confere a escolha dos pontos", () => {
        const analista = { classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ANALISTA };
        const hibrido = { classe: ClasseEnum.EXPERIMENTO_HIBRIDO };
        const engenheiro = {
            classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ENGENHEIRO,
        };
        const validar = (formacao: FormacaoDto, ...bonus: AtributoEnum[]): number =>
            new LeitorClasse(formacao).conferirPontosBonus(bonus).length;
        expect(validar(engenheiro, INTELECTO, FORCA)).toBe(0);
        expect(validar(engenheiro, INTELECTO, DESTREZA)).toBe(0);
        expect(validar(engenheiro, INTELECTO, VIGOR)).toBe(1);
        expect(validar(analista, INTELECTO, INTELECTO)).toBe(0);
        expect(validar(analista, INTELECTO, LUTA)).toBe(1);
        expect(validar(hibrido, VIGOR, MEDICINA)).toBe(0);
        expect(validar(hibrido, VIGOR, VIGOR)).toBe(1);
        expect(validar(hibrido, VIGOR, PONTARIA)).toBe(1);
        expect(validar(hibrido, VIGOR)).toBe(1);
    });
});
