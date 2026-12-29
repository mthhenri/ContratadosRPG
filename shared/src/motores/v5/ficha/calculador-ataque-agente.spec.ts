import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerTexto } from "../_livro/livro";
import { escreverFormula } from "../comum";
import {
    AlcanceEnum, ArquetipoEnum, AtributoEnum, ClasseEnum, CondicaoEnum, HabilidadeEnum, ItemEnum,
    MaestriaEnum, ModuloFragmentoEnum, MoldeDomEnum, PenalidadeEnergiaEnum, TipoDanoEnum,
    UsoFragmentoEnum,
} from "../enums";
import type { FragmentoAgente } from "../fragmentos";
import { calcularAgente } from "./agente";
import type { AtaqueAgente, SituacaoAtaque } from "./ataque-agente";
import { CalculadorAtaqueAgente } from "./calculador-ataque-agente";
import type { AgenteCalcularDto as Agente } from "./ficha.dtos";

const FACA = criarItem(ItemEnum.ARMA_MEDIANA, { id: "faca", modificacoes: { SANGRAMENTO: 1 } });
const PISTOLA = criarItem(ItemEnum.PISTOLA, { id: "pistola" });
const TORRETA = criarItem(ItemEnum.TORRETA, { id: "torreta" });
const GRANADA = criarItem(ItemEnum.GRANADA_DE_MAO, { id: "granada", emUso: false });

/** Um Guerreiro de Nível 10, com o que o teste mudar nele. */
function criarCalculador(
    mudancas: Partial<Agente> = {}, situacao: SituacaoAtaque = {},
): CalculadorAtaqueAgente {
    const agente: Agente = {
        classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO, nivel: 10,
        atributos: criarAtributos({ FORCA: 6, VIGOR: 2, INTELECTO: 3, PONTARIA: 4, LUTA: 4 }),
        habilidades: [], vidaAtual: 50, energiaAtual: 20,
        itens: [FACA, PISTOLA, TORRETA, GRANADA],
        ...mudancas,
    };

    return new CalculadorAtaqueAgente(agente, calcularAgente(agente), situacao);
}

/** Um Fragmento de Dano Físico, na carne ou num item. */
function criarFragmento(extra: Partial<FragmentoAgente> = {}): FragmentoAgente {
    return {
        id: "f", modulo: ModuloFragmentoEnum.VII, uso: UsoFragmentoEnum.NA_CARNE,
        doms: [{ molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } }], ...extra,
    };
}

const escreverDano = ({ dano }: AtaqueAgente): string => escreverFormula(dano.formula);

describe("o ataque com uma arma — livro, Combate e Dano", () => {
    it("junta o teste da ficha, o item e a habilidade, com o nome de cada parcela", () => {
        const { teste } = criarCalculador({
            itens: [criarItem(ItemEnum.PISTOLA, { id: "pistola", modificacoes: { MIRA_DOT: 2 } })],
        }, { usadas: [{ habilidade: HabilidadeEnum.MARCAR_ALVO }] })
            .calcularArma({ armaId: "pistola" });

        expect(teste.atributo).toBe(AtributoEnum.PONTARIA);
        expect(teste.dados.parcelas.map(({ origem }) => origem)).toEqual([
            "Pontaria", "Marcar Alvo",
        ]);
        expect(teste.valor).toEqual({
            total: 14,
            parcelas: [{ origem: "Nível", valor: 10 }, { origem: "Mira Dot", valor: 4 }],
        });
    });

    it("o crítico leva os dados ao máximo, com os Fragmentos à parte", () => {
        const ataque = criarCalculador({ fragmentos: [criarFragmento()] })
            .calcularArma({ armaId: "faca" });

        // 2D6 + 6 da arma, e o 1D6 do Módulo VII.
        expect(ataque.danoCritico.map(({ dano }) => dano)).toEqual([18, 6]);
    });

    it("a Adrenalina sobe um degrau só no corpo a corpo", () => {
        expect(lerTexto("Itens Medicinais")).toContain("Sobe o dano corpo a corpo um degrau");

        const calculador = criarCalculador({ itensAtivos: [ItemEnum.ADRENALINA] });

        expect(escreverDano(calculador.calcularArma({ armaId: "faca" }))).toBe("2D8 + 6");
        expect(escreverDano(calculador.calcularArma({ armaId: "pistola" }))).toBe("1D6");

        // Força 6 e Vigor 2: o Corpo sai de 1D8 para 1D10.
        expect(escreverDano(calculador.calcularSoco())).toBe("1D10");
    });

    it("recusa o item solto ou Quebrado e o que o agente não tem", () => {
        const solta = criarCalculador({ itens: [{ ...FACA, emUso: false }] });

        expect(() => solta.calcularArma({ armaId: "faca" })).toThrow("está solto, Quebrado");
        expect(() => solta.calcularArma({ armaId: "outra" })).toThrow("não tem o item");
    });
});

describe("a Torreta — livro, Exóticos", () => {
    it("usa a Pontaria e a Proficiência do dono, sem nenhum outro bônus", () => {
        const texto = lerTexto("Exóticos");

        expect(texto).toContain("sem nenhum outro bônus");
        expect(texto).toContain("Braços Pesados não afeta o dano dela");

        const calculador = criarCalculador({
            legados: [2],
            penalidadesEnergia: [PenalidadeEnergiaEnum.BRACOS_PESADOS],
            fragmentos: [criarFragmento()],
        }, { usadas: [{ habilidade: HabilidadeEnum.MARCAR_ALVO }] });

        const { dano, danoFragmentos, teste } = calculador.calcularArma({ armaId: "torreta" });

        expect(teste.dados).toEqual({ total: 3, parcelas: [{ origem: "Pontaria", valor: 3 }] });
        expect(teste.valor.total).toBe(10);
        expect(escreverFormula(dano.formula)).toBe("1D12");
        expect(danoFragmentos).toEqual([]);

        // O mesmo dono, com a pistola, leva tudo isso.
        const pistola = calculador.calcularArma({ armaId: "pistola" });

        expect(pistola.teste.valor.total).toBe(12);
        expect(pistola.danoFragmentos).toHaveLength(1);
    });

    it("o Fragmento acoplado nela vale, com o Módulo que a Anomalia sobe", () => {
        const nela = criarFragmento({ uso: UsoFragmentoEnum.ACOPLADO, itemId: "torreta" });

        const listarFaces = (habilidades: readonly HabilidadeEnum[]) =>
            criarCalculador({ fragmentos: [nela], habilidades })
                .calcularArma({ armaId: "torreta" })
                .danoFragmentos.map(({ dados }) => dados[0].faces);

        expect(listarFaces([])).toEqual([6]);
        expect(listarFaces([HabilidadeEnum.ANOMALIA])).toEqual([8]);
    });
});

describe("as condições de quem ataca — livro, Condições de Dano e Maestrias", () => {
    const sangrar = (mudancas: Partial<Agente>) =>
        criarCalculador(mudancas).calcularArma({ armaId: "faca" }).condicoes[0];

    it("o limite de acúmulos é o Intelecto; com o Dilacerar, a Força", () => {
        const habilidades = [HabilidadeEnum.DILACERAR];

        // DT = 10 + Nível + 2 × atributo.
        expect(sangrar({})).toMatchObject({
            condicao: CondicaoEnum.SANGRAMENTO, dt: 26, maximoAcumulos: 3, turnos: 3,
        });
        expect(sangrar({ habilidades })).toMatchObject({ dt: 32, maximoAcumulos: 6 });
    });

    it("a Dose Certa tira o teste e dá 1 turno a mais", () => {
        expect(sangrar({ maestria: MaestriaEnum.DOSE_CERTA }))
            .toMatchObject({ dt: null, turnos: 4 });
    });
});

describe("o explosivo e o item da mesa — livro, Explosivos", () => {
    it("o explosivo sai da mochila, e a DT para perceber é a de Intelecto", () => {
        const itens = [{ ...GRANADA, modificacoes: { POSICIONAVEL: 2 } }];
        const pronto = criarCalculador({ itens }).calcularExplosivo({ explosivoId: "granada" });

        expect(pronto.teste.atributo).toBe(AtributoEnum.PONTARIA);
        expect(pronto.dtPerceber).toBe(26 + 2);
        expect(pronto.danoCritico[0].dano).toBe(30);
    });

    it("o item da mesa usa o que ela escreveu, com os legados do agente", () => {
        const ataque = criarCalculador({ legados: [2] }).calcularPersonalizado({
            nome: "Arpão", atributo: AtributoEnum.FORCA, alcance: AlcanceEnum.CURTO, tipo: null,
            dano: { dados: [{ quantidade: 2, faces: 6 }], fixo: 1 },
        });

        expect(ataque.teste.valor.total).toBe(12);
        expect(escreverDano(ataque)).toBe("2D6 + 1");
        expect(ataque.dano.formula.parcelas[0].origem).toBe("Arpão");
    });
});
