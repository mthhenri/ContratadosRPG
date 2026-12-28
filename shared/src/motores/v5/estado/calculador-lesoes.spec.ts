import { describe, expect, it } from "vitest";

import {
    AtributoEnum, DesvantagemProteseEnum, GrauLesaoEnum, NumeroAgenteEnum, TipoProteseEnum,
} from "../enums";
import { lerSecao, lerTabelas } from "../_livro/livro";
import { CalculadorLesoes, type Lesao, type Protese } from "./calculador-lesoes";
import { GRAUS_LESAO } from "./lesoes.dados";

const { LEVE, GRAVE, MORTAL } = GrauLesaoEnum;
const { FORCA, LUTA } = AtributoEnum;
const { EXIGENTE, PESADA, QUEBRADICA, RUIDOSA } = DesvantagemProteseEnum;

const REPARO: Protese = { tipo: TipoProteseEnum.REPARO };

/** Uma prótese de Conversão com a desvantagem escolhida. */
function converter(desvantagem: DesvantagemProteseEnum, quebrada = false): Protese {
    return { tipo: TipoProteseEnum.CONVERSAO, desvantagem, quebrada };
}

/** Uma lesão na Força, com o que o teste mudar nela. */
function criarLesao(grau: GrauLesaoEnum, resto: Partial<Lesao> = {}): Lesao {
    return { id: "antiga", atributo: FORCA, grau, ...resto };
}

describe("calcularGrau — livro, Lesões, Quando Acontece", () => {
    const motor = new CalculadorLesoes([]);

    it("segue o exemplo do livro: 170 de dano contra 110 de Vida é Grave", () => {
        expect(motor.calcularGrau(170, 110)).toBe(GRAVE);
    });

    it("muda de grau em 1 ×, 1,5 × e 2 × a Vida máxima", () => {
        const graus = [109, 110, 164, 165, 219, 220].map((dano) => motor.calcularGrau(dano, 110));

        expect(graus).toEqual([null, LEVE, LEVE, GRAVE, GRAVE, MORTAL]);
    });

    it("com Vida ímpar, 1,5 × não arredonda para baixo", () => {
        // 1,5 × 97 = 145,5.
        expect(motor.calcularGrau(145, 97)).toBe(LEVE);
        expect(motor.calcularGrau(146, 97)).toBe(GRAVE);
    });
});

describe("calcularEfeito — livro, Lesões e Próteses", () => {
    const motor = new CalculadorLesoes([]);
    const nada = { dados: 0, valor: 0, pontos: 0, perda: false };

    it("cada grau tira uma coisa", () => {
        expect(motor.calcularEfeito(criarLesao(LEVE))).toEqual({ ...nada, dados: -1 });
        expect(motor.calcularEfeito(criarLesao(GRAVE))).toEqual({ ...nada, valor: -3 });
        expect(motor.calcularEfeito(criarLesao(MORTAL)))
            .toEqual({ ...nada, pontos: -2, perda: true });
    });

    it("com Reparo, a Grave pesa como Leve, e a Mortal só devolve a capacidade", () => {
        const grave = criarLesao(GRAVE, { protese: REPARO });
        const mortal = criarLesao(MORTAL, { protese: REPARO });

        expect(motor.calcularEfeito(grave)).toEqual({ ...nada, dados: -1 });
        expect(motor.calcularEfeito(mortal)).toEqual({ ...nada, pontos: -2 });
    });

    it("com Conversão, some tudo, até a Quebradiça quebrar", () => {
        const lesoes = [PESADA, RUIDOSA, EXIGENTE, QUEBRADICA]
            .map((desvantagem) => criarLesao(MORTAL, { protese: converter(desvantagem) }));

        for (const lesao of lesoes) {
            expect(motor.calcularEfeito(lesao)).toEqual(nada);
        }

        const quebrada = criarLesao(MORTAL, { protese: converter(QUEBRADICA, true) });

        expect(motor.calcularEfeito(quebrada)).toEqual({ ...nada, pontos: -2, perda: true });
    });

    it("suprimida, só os 2 pontos da Mortal continuam", () => {
        const efeitos = GRAUS_LESAO
            .map((grau) => motor.calcularEfeito(criarLesao(grau, { suprimida: true })));

        expect(efeitos).toEqual([nada, nada, { ...nada, pontos: -2 }]);
    });
});

describe("adicionarLesao — livro, Lesões, Evolução", () => {
    /** Os graus que ficam depois de receber uma lesão nova na Força. */
    function receber(antigas: readonly Lesao[], grau: GrauLesaoEnum): readonly GrauLesaoEnum[] {
        return new CalculadorLesoes(antigas)
            .adicionarLesao({ id: "nova", atributo: FORCA, grau })
            .map((lesao) => lesao.grau);
    }

    it("duas do mesmo grau sobem uma vez", () => {
        expect(receber([criarLesao(LEVE)], LEVE)).toEqual([GRAVE]);
        expect(receber([criarLesao(GRAVE)], GRAVE)).toEqual([MORTAL]);
    });

    it("a que subiu se junta a outra do novo grau", () => {
        expect(receber([criarLesao(GRAVE), criarLesao(LEVE)], LEVE)).toEqual([MORTAL]);
    });

    it("graus ou atributos diferentes convivem, e a Mortal não sobe", () => {
        expect(receber([criarLesao(LEVE)], GRAVE)).toEqual([LEVE, GRAVE]);
        expect(receber([criarLesao(LEVE, { atributo: LUTA })], LEVE)).toEqual([LEVE, LEVE]);
        expect(receber([criarLesao(MORTAL)], MORTAL)).toEqual([MORTAL, MORTAL]);
    });

    it("com Reparo ela segue Grave: outra Leve não se junta, outra Grave sim", () => {
        const reparada = criarLesao(GRAVE, { protese: REPARO });

        expect(receber([reparada], LEVE)).toEqual([GRAVE, LEVE]);
        expect(receber([reparada], GRAVE)).toEqual([MORTAL]);
    });

    it("a prótese se perde quando a lesão sobe", () => {
        const comProtese = criarLesao(LEVE, { protese: converter(PESADA) });
        const nova = { id: "nova", atributo: FORCA, grau: LEVE };

        expect(new CalculadorLesoes([comProtese]).adicionarLesao(nova))
            .toEqual([{ id: "nova", atributo: FORCA, grau: GRAVE }]);
    });
});

describe("o que as lesões mudam na ficha — livro, Lesões e Próteses", () => {
    it("Leve tira dado, Grave tira do resultado, e a Exigente tira do limite de gasto", () => {
        const motor = new CalculadorLesoes([
            criarLesao(LEVE),
            criarLesao(GRAVE),
            criarLesao(MORTAL, { protese: converter(EXIGENTE) }),
        ]);

        const { DADOS_TESTE, LIMITE_GASTO, VALOR_TESTE } = NumeroAgenteEnum;

        expect(motor.listarBonus()).toEqual([
            { origem: "Lesão Leve", valor: -1, numero: DADOS_TESTE, atributo: FORCA },
            { origem: "Lesão Grave", valor: -3, numero: VALOR_TESTE, atributo: FORCA },
            { origem: "Prótese Exigente", valor: -1, numero: LIMITE_GASTO },
        ]);
    });

    it("lista os pontos de cada Mortal, e só do atributo pedido", () => {
        const motor = new CalculadorLesoes([
            criarLesao(MORTAL),
            criarLesao(MORTAL),
            criarLesao(LEVE),
            criarLesao(MORTAL, { atributo: LUTA, protese: converter(PESADA) }),
        ]);

        const perdidos = { origem: "Lesão Mortal", valor: -2 };

        expect(motor.listarPontosPerdidos(FORCA)).toEqual([perdidos, perdidos]);
        expect(motor.listarPontosPerdidos(LUTA)).toEqual([]);
    });

    it("a Pesada ocupa 1 na Leve, 2 na Grave e 3 na Mortal", () => {
        const pesadas = GRAUS_LESAO.map((grau) => criarLesao(grau, { protese: converter(PESADA) }));
        const pesos = pesadas.map((lesao) => new CalculadorLesoes([lesao]).calcularPesoProteses());

        expect(pesos).toEqual([1, 2, 3]);
        expect(new CalculadorLesoes([...pesadas, criarLesao(MORTAL)]).calcularPesoProteses())
            .toBe(6);
    });

    it("a Mortal com Reparo conta para a aposentadoria, e com Conversão não", () => {
        const proteses = [undefined, REPARO, converter(PESADA), converter(QUEBRADICA, true)];
        const lesoes = proteses.map((protese) => criarLesao(MORTAL, { protese }));

        expect(new CalculadorLesoes([...lesoes, criarLesao(GRAVE)]).contarMortais()).toBe(3);
    });
});

describe("calcularCusto — livro, Próteses e Neuropróteses", () => {
    const motor = new CalculadorLesoes([]);

    it("segue a tabela do livro, em que a Leve não tem Reparo", () => {
        const [[, ...linhas]] = lerTabelas(lerSecao("Próteses e Neuropróteses"));
        const tipos = [TipoProteseEnum.REPARO, TipoProteseEnum.CONVERSAO];

        const custos = tipos.map((tipo) => GRAUS_LESAO.map((grau) => {
            const custo = motor.calcularCusto(grau, tipo, 0);

            return custo === null ? "—" : `D$ ${custo}`;
        }));

        expect(custos).toEqual(linhas.map(([, ...celulas]) => celulas));
    });

    it("o Cirurgião Privado tira 100 por nível", () => {
        expect(motor.calcularCusto(LEVE, TipoProteseEnum.CONVERSAO, 5)).toBe(500);
        expect(motor.calcularCusto(LEVE, TipoProteseEnum.REPARO, 5)).toBeNull();
    });
});
