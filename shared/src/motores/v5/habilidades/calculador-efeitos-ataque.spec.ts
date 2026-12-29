import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerTexto } from "../_livro/livro";
import { escreverFormula } from "../comum";
import { AtributoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum } from "../enums";
import {
    CalculadorEfeitosAtaque, type EfeitosAtaque, type EntradaEfeitosAtaque,
} from "./calculador-efeitos-ataque";

const H = HabilidadeEnum;
const ATRIBUTOS = criarAtributos({ LUTA: 4, FORCA: 3, VIGOR: 5, PONTARIA: 2, DESTREZA: 6 });

/** O que muda num ataque de quem não tem nenhuma passiva, a não ser que o teste diga. */
function calcular(entrada: Partial<EntradaEfeitosAtaque>): EfeitosAtaque {
    return new CalculadorEfeitosAtaque({
        atributos: ATRIBUTOS, conhecidas: [], usadas: [], ...entrada,
    }).calcular();
}

/** Um ataque com esta arma, sem modificação. */
function atacarCom(item: ItemEnum): Pick<EntradaEfeitosAtaque, "ataque"> {
    return { ataque: { arma: criarItem(item), atributos: ATRIBUTOS } };
}

/** Cada parcela de dano com o nome e a fórmula. */
function listarDano({ parcelasDano }: EfeitosAtaque): readonly string[] {
    return parcelasDano.map((parcela) => `${parcela.origem}: ${escreverFormula(parcela)}`);
}

describe("CalculadorEfeitosAtaque — livro, Usando Habilidades e Maestrias", () => {
    it("sem nada usado, nada muda: Luta no soco e margem de 1", () => {
        expect(calcular({})).toEqual({
            atributoTeste: AtributoEnum.LUTA, dadosTeste: [], valorTeste: [], margemCritico: 1,
            parcelasDano: [], resistenciaIgnorada: [],
        });
    });

    it("a troca de atributo vale para o que usa o atributo do teste", () => {
        const { atributoTeste, valorTeste, resistenciaIgnorada } = calcular({
            usadas: [
                { habilidade: H.ATAQUE_CALCULADO }, { habilidade: H.GOLPE_ESMAGADOR },
                { habilidade: H.JOGO_DE_CORPO },
            ],
        });

        expect(atributoTeste).toBe(AtributoEnum.VIGOR);
        expect(valorTeste).toEqual([{ origem: "Ataque Calculado (Vigor)", valor: 5 }]);
        expect(resistenciaIgnorada).toEqual([{ origem: "Golpe Esmagador", valor: 15 }]);
    });

    it("quem escolhe entre dado e valor recebe só um dos dois", () => {
        const usar = (escolha: "DADO" | "VALOR"): EfeitosAtaque => calcular({
            avulso: { faces: 8, corpoACorpo: true, atributo: AtributoEnum.LUTA },
            usadas: [
                { habilidade: H.NA_BASE_DO_ODIO, escolha },
                { habilidade: H.PLANEJAMENTO_TATICO, escolha },
            ],
        });

        const comDado = usar("DADO");
        const comValor = usar("VALOR");

        expect(listarDano(comDado)).toEqual(["Na Base do Ódio: 1D8"]);
        expect(comDado.dadosTeste).toEqual([{ origem: "Planejamento Tático", valor: 1 }]);
        expect(comDado.valorTeste).toEqual([]);

        expect(listarDano(comValor)).toEqual([]);
        expect(comValor.dadosTeste).toEqual([]);
        expect(comValor.valorTeste).toEqual([
            { origem: "Na Base do Ódio", valor: 2 }, { origem: "Planejamento Tático", valor: 3 },
        ]);
    });

    it("cada Maestria entra só no ataque dela", () => {
        const texto = lerTexto("Maestrias");

        expect(texto).toContain("Seus ataques corpo a corpo somam o dano do seu Corpo");
        expect(texto).toContain("à distância ignoram resistência igual à sua Pontaria");

        const pistola = atacarCom(ItemEnum.PISTOLA);
        const { PESO_DO_CORPO, TIRO_LIMPO } = MaestriaEnum;

        // Força 3 + Vigor 5 dá 8 de Pontuação Corporal, que é 1D8.
        expect(listarDano(calcular({ maestria: PESO_DO_CORPO }))).toEqual(["Peso do Corpo: 1D8"]);
        expect(listarDano(calcular({ ...pistola, maestria: PESO_DO_CORPO }))).toEqual([]);

        expect(calcular({ ...pistola, maestria: TIRO_LIMPO }).resistenciaIgnorada)
            .toEqual([{ origem: "Tiro Limpo", valor: 2 }]);
        expect(calcular({ maestria: TIRO_LIMPO }).resistenciaIgnorada).toEqual([]);
    });

    it("o Olho Fixo deixa o alvo na mira do Treinamento Avançado", () => {
        const pistola = atacarCom(ItemEnum.PISTOLA);
        const usadas = [{ habilidade: H.TREINAMENTO_AVANCADO }];
        const maestria = MaestriaEnum.OLHO_FIXO;

        expect(calcular({ ...pistola, usadas }).margemCritico).toBe(1);
        expect(calcular({ ...pistola, usadas, naMira: true }).margemCritico).toBe(2);
        expect(calcular({ ...pistola, usadas, maestria }).margemCritico).toBe(2);
        expect(calcular({ usadas, maestria }).margemCritico).toBe(1);
    });

    it("a situação entra depois das habilidades e das Maestrias", () => {
        const efeitos = calcular({
            usadas: [{ habilidade: H.FORCA_BRUTA }], maestria: MaestriaEnum.PESO_DO_CORPO,
            degrausSoco: 1, intelectoPontoFraco: 5, flanqueando: true, alvoFragil: true,
            bracosPesados: 1,
        });

        expect(efeitos.parcelasDano.map(({ origem }) => origem)).toEqual([
            "Força Bruta", "Peso do Corpo", "Ponto Fraco", "Flanqueando", "Alvo Frágil",
            "Braços Pesados",
        ]);

        // Flanqueando soma o dado da base; Braços Pesados tira o atual, um degrau acima.
        expect(efeitos.parcelasDano[3].dados).toEqual([{ quantidade: 1, faces: 8 }]);
        expect(efeitos.parcelasDano[5].dados).toEqual([{ quantidade: -1, faces: 10 }]);
    });
});
