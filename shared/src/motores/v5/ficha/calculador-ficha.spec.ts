import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { lerTexto } from "../_livro/livro";
import { ArquetipoEnum, ClasseEnum, CondicaoEnum, HabilidadeEnum, MaestriaEnum } from "../enums";
import type { Agente, AgenteCalculado } from "./agente-ficha";
import { CalculadorFicha } from "./calculador-ficha";
import { montarResumo, resumirEmJogo } from "./resumo";

/** Um Guerreiro de Nível 4 com a Vida cheia, com o que o teste mudar nele. */
function calcular(mudancas: Partial<Agente> = {}): AgenteCalculado {
    return new CalculadorFicha({
        classe: ClasseEnum.COMBATENTE,
        arquetipo: ArquetipoEnum.GUERREIRO,
        nivel: 4,
        atributos: criarAtributos({ LUTA: 5, FORCA: 3, VIGOR: 3, DESTREZA: 2, VONTADE: 3 }),
        habilidades: [],
        vidaAtual: 999,
        energiaAtual: 999,
        ...mudancas,
    }).calcular();
}

const listarCondicoes = ({ condicoes }: AgenteCalculado): readonly CondicaoEnum[] =>
    condicoes.map(({ condicao }) => condicao);

describe("a ordem das contas", () => {
    it("Machucado é com menos da metade da Vida — livro, Machucado", () => {
        expect(lerTexto("Machucado")).toContain("Com menos da metade da Vida máxima");

        const { total } = calcular().vidaMaxima;
        const metade = Math.ceil(total / 2);

        expect(calcular({ vidaAtual: metade }).machucado).toBe(false);

        const machucado = calcular({ vidaAtual: metade - 1 });

        expect(machucado.machucado).toBe(true);
        expect(listarCondicoes(machucado)).toContain(CondicaoEnum.MACHUCADO);
    });

    it("o bônus de quem está Machucado entra depois da Vida — livro, Autopreservação", () => {
        const habilidades = [HabilidadeEnum.AUTOPRESERVACAO];

        const inteiro = calcular({ habilidades });
        const machucado = calcular({ habilidades, vidaAtual: 1 });

        // Soma a Vontade, que é 3.
        expect(machucado.defesa.total - inteiro.defesa.total).toBe(3);
        expect(machucado.vidaMaxima).toEqual(inteiro.vidaMaxima);
    });

    it("o peso diz se ele está Sobrecarregado, e a condição muda os outros números", () => {
        const { inventarioMaximo } = calcular();

        const noLimite = calcular({ pesoAvulso: inventarioMaximo.total });
        const acima = calcular({ pesoAvulso: inventarioMaximo.total + 0.1 });

        expect(noLimite.sobrecarregado).toBe(false);
        expect(acima.sobrecarregado).toBe(true);
        expect(listarCondicoes(acima)).toContain(CondicaoEnum.SOBRECARREGADO);
        expect(acima.deslocamento.total).toBeLessThan(noLimite.deslocamento.total);
    });

    it("Aparar é a Defesa mais a Luta, e só de quem tem a Maestria — livro, Maestrias", () => {
        const { aparar, defesa } = calcular({ maestria: MaestriaEnum.APARAR });

        expect(aparar?.total).toBe(defesa.total + 5);
        expect(calcular().aparar).toBeNull();
    });

    it("a mesma entrada dá sempre a mesma ficha", () => {
        expect(calcular()).toEqual(calcular());
    });
});

describe("resumo", () => {
    it("leva os números principais e a atual nunca passa da máxima", () => {
        const calculado = calcular();
        const resumo = montarResumo(4, calculado);

        expect(resumo.vidaAtual).toBe(resumo.vidaMaxima);
        expect(resumo.energiaAtual).toBe(resumo.energiaMaxima);
        expect(resumo).toMatchObject({ nivel: 4, defesa: calculado.defesa.total });
    });

    it("em jogo, separa os dados de Iniciativa que não são da Destreza", () => {
        const calculado = calcular();
        const { dadoExtraIniciativa, destreza } = resumirEmJogo(4, calculado);

        expect(destreza).toBe(2);
        expect(dadoExtraIniciativa).toBe(calculado.dadosIniciativa.total - 2);

        // Com a Destreza negativa, todo dado que ele tem veio de outro lugar.
        const lento = calcular({ atributos: criarAtributos({ DESTREZA: -1 }) });

        expect(resumirEmJogo(4, lento).dadoExtraIniciativa).toBe(lento.dadosIniciativa.total);
    });

    it("em jogo, diz como ele está", () => {
        const morrendo = calcular({ vidaAtual: 0, condicoes: [CondicaoEnum.MORRENDO] });

        expect(resumirEmJogo(4, morrendo))
            .toMatchObject({ morrendo: true, machucado: true, inconsciente: true });

        expect(resumirEmJogo(4, calcular()))
            .toMatchObject({ morrendo: false, machucado: false, sobrecarregado: false });
    });
});
