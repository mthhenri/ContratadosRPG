import { describe, expect, it } from "vitest";

import { calcularMaximo, escreverFormula } from "../comum";
import {
    calcularFraqueza, CalculadorAtaqueCriatura, CalculadorResistencias, contarBases,
    contarBasesCarregadas, estaMachucada, intercalarTurnos, type AtaqueCriatura,
    type ProtecaoCriatura,
} from "../criatura";
import { obterTipoCondicao, repartirDano, type DanoTipado } from "../dano";
import { CalculadorDano } from "../defesa";
import {
    AlcanceEnum, ArmaNpcEnum, AtributoEnum, CadenciaEnum, CategoriaNpcEnum, CondicaoEnum,
    DescansoEnum, GrauLesaoEnum, HabilidadeEnum, ItemEnum, ModuloFragmentoEnum, NivelAmeacaEnum,
    PesoCenaEnum, ReacaoEnum, RegeneracaoEnum, SubtipoDanoEnum, TenacidadeEnum, TipoAcaoEnum,
    TipoDanoEnum,
} from "../enums";
import { avaliarTesteMedo, CalculadorMorrendo, PESO_POR_AMEACA, PESOS_CENA } from "../estado";
import type { AtaqueAgente } from "../ficha";
import { extrairFragmento } from "../fragmentos";
import { avaliarUso, CalculadorEfeito } from "../habilidades";
import { CalculadorAtaqueNpc, CalculadorBando, CalculadorNpc } from "../npc";
import { alterarItem, definirEstado, somarEstado } from "../preparador";
import { AplicadorDescanso, CalculadorCura } from "../recuperacao";
import { criarAtributos } from "../_livro/atributos";
import {
    AgenteMesa, CriaturaMesa, montarTeste, rolarFormula, rolarTeste, separarPartes, usarDados,
    type Iniciativa,
} from "../_livro/mesa";
import { acumularCondicao, montarCondicaoCombate, type CondicaoLida } from "./condicoes-combate";
import { ordenarRodada } from "./ordem-rodada";
import { rerolarDados } from "./rerolagem";

// A prova geral: um combate inteiro em que todo número sai do motor. Os dados já vêm escolhidos, e
// cada valor esperado foi calculado à mão pelo livro e pelo Guia. Cada `it` continua de onde o
// anterior parou: se um falhar, comece por ele.
//
// Quatro agentes de Nível 7 enfrentam uma criatura do mesmo Nível, feita para dois deles, e um
// Bando de quatro Operativos de Nível 3.

const { DESTREZA, INTELECTO, LUTA, MEDICINA, PONTARIA, VIGOR, VONTADE } = AtributoEnum;
const { ABALADO, ATORDOADO, ENVENENADO, MORRENDO, SANGRAMENTO } = CondicaoEnum;
const { BALISTICO, FISICO, MENTAL, QUIMICO } = TipoDanoEnum;
const { BLOQUEAR, ESQUIVAR } = ReacaoEnum;

const H = HabilidadeEnum;

// Vida 87, Energia 36, Defesa 17. Atira com um par de Pistolas.
const artilheiro = new AgenteMesa("CMB-07");

// Vida 53, Energia 41, Defesa 17. Destreza 0.
const engenheiro = new AgenteMesa("ESP-07");

// Vida 44, Energia 39, Defesa 17. Limite de gasto 12.
const comandante = new AgenteMesa("SUP-07");

// Vida 110, Energia 43, Defesa 17. Luta com uma Motosserra.
const bestial = new AgenteMesa("BES-07");

const NIVEL = 7;

const PROTECAO: ProtecaoCriatura = {
    resistenciaDano: 2,
    resistencias: [
        { tipo: BALISTICO, valor: 10 },
        { tipo: FISICO, subtipo: SubtipoDanoEnum.CORTE, valor: 8 },
    ],
    fraquezas: [{ tipo: QUIMICO, subtipo: SubtipoDanoEnum.TOXICO, valor: calcularFraqueza(NIVEL) }],
};

const criatura = new CriaturaMesa({
    nivel: NIVEL,
    efetivo: 2,
    tenacidade: TenacidadeEnum.QUEBRADICA,

    // 37 pontos, e nenhum passa de 6.
    atributos: criarAtributos({
        LUTA: 6, FORCA: 6, VONTADE: 5, INTELECTO: 4, SOCIAL: 4, DESTREZA: 3, VIGOR: 3,
        SENTIDOS: 2, PONTARIA: 2, MEDICINA: 2,
    }),
}, PROTECAO);

const OPERATIVO = { categoria: CategoriaNpcEnum.OPERATIVO, nivel: 3 };

const operativo = new CalculadorNpc(OPERATIVO);
const bando = new CalculadorBando({ membros: 4, membro: OPERATIVO });

let vidaBando = bando.calcularVida();

/** O dano de um ataque da criatura, que tem Cadência Dupla. */
function montarDano(ataque: AtaqueCriatura): CalculadorAtaqueCriatura {
    return new CalculadorAtaqueCriatura(
        { nivel: NIVEL, cadencia: CadenciaEnum.DUPLA }, ataque,
    );
}

const garras = montarDano({
    bases: contarBases(TipoAcaoEnum.MOVIMENTO), dados: [{ quantidade: 2, faces: 6 }],
});

const mordida = montarDano({
    bases: contarBases(TipoAcaoEnum.PADRAO), dados: [{ quantidade: 3, faces: 10 }],
    condicao: { condicao: SANGRAMENTO, dado: { quantidade: 1, faces: 6 } },
});

const grito = montarDano({
    bases: contarBases(TipoAcaoEnum.COMPLETA), dados: [{ quantidade: 2, faces: 6 }],
    condicao: { condicao: ABALADO }, mental: true, area: AlcanceEnum.CURTO,
});

const esmagar = montarDano({
    bases: contarBasesCarregadas(1), dados: [{ quantidade: 6, faces: 10 }],
});

/** Rola o dano da arma e o dos Fragmentos, já repartido pelos tipos. */
function rolarDano(
    { dano, danoFragmentos }: AtaqueAgente, ...dados: readonly (readonly number[])[]
): readonly DanoTipado[] {
    const [daArma, ...dosFragmentos] = dados;

    return [
        ...repartirDano(rolarFormula(dano.formula, ...daArma).total, dano),
        ...danoFragmentos.map((fragmento, indice) => ({
            dano: rolarFormula({ dados: fragmento.dados, fixo: 0 }, ...dosFragmentos[indice]).total,
            tipo: fragmento.tipo,
        })),
    ];
}

/** A criatura sofre uma condição de dano no começo do turno dela. */
function sofrerCondicao(condicao: CondicaoEnum, ...dados: readonly number[]): number {
    const { acumulos = 0, faces = 0 } = criatura.lerCondicao(condicao)!;
    const formula = { dados: [{ quantidade: acumulos, faces }], fixo: 0 };
    const { total } = rolarFormula(formula, ...dados);

    return criatura.sofrer({ partes: [{ dano: total, ...obterTipoCondicao(condicao) }] });
}

/** Põe na criatura a condição que o ataque leva. A de dano soma um acúmulo. */
function porCondicaoGolpe({ condicoes: [levada] }: AtaqueAgente): void {
    const { dadoPorAcumulo, maximoAcumulos, turnos } = levada;
    const condicao = levada.condicao as CondicaoLida["condicao"];

    if (!dadoPorAcumulo || maximoAcumulos === null) {
        criatura.porCondicao(montarCondicaoCombate({ condicao, turnos }));

        return;
    }

    const antes = criatura.lerCondicao(condicao);
    const atual = antes && {
        acumulos: antes.acumulos!, faces: antes.faces!, turnos: antes.rodadasRestantes!,
    };
    const { faces } = dadoPorAcumulo;
    const acumulada = acumularCondicao(atual ?? null, { faces, turnos, maximo: maximoAcumulos });

    if (acumulada) criatura.porCondicao(montarCondicaoCombate({ condicao, ...acumulada }));
}

describe("Prova geral — um combate inteiro só pelo motor", () => {
    it("antes da luta: as barras de todos e os ataques da criatura", () => {
        expect([artilheiro, engenheiro, comandante, bestial].map(({ barras }) => barras)).toEqual([
            { vida: 87, extra: 0, energia: 36 },
            { vida: 53, extra: 0, energia: 41 },
            { vida: 44, extra: 0, energia: 39 },
            { vida: 110, extra: 0, energia: 43 },
        ]);

        // (50 + 15 × 7 + 10 × 3) × 2 × 0,75 = 277,5.
        expect(criatura.vida).toBe(277);
        expect(criatura.numeros.obterDefesa()).toBe(26);

        // Custo 10 + 8 ÷ 2 + 2 × 3 = 20, de 10 + 3 × 7 = 31 pontos.
        expect(new CalculadorResistencias(NIVEL, PROTECAO).listarProblemas()).toEqual([]);

        // Cada base vale (15 + 7) × 2 ÷ 3 = 14.
        const ataques = [garras, mordida, grito, esmagar];

        expect(ataques.map((ataque) => escreverFormula(ataque.montarFormula()))).toEqual([
            // 14 − 6.
            "2D6 + 8",

            // 28 − 15 − 3 do Sangramento.
            "3D10 + 10",

            // 42 × 3 ÷ 4 = 31, e 31 ÷ 2,5 = 12; 12 − 6.
            "2D6 + 6",

            // 56 − 30.
            "6D10 + 26",
        ]);
        expect(ataques.flatMap((ataque) => ataque.listarProblemas())).toEqual([]);

        // 4 × (50 + 5 × 3).
        expect(vidaBando).toBe(260);
        expect([operativo.calcularDefesa(), operativo.calcularDt()]).toEqual([15, 17]);
    });

    it("Teste de Medo: só o Engenheiro falha, e perde 1 dado diante dela", () => {
        const peso = PESO_POR_AMEACA[NivelAmeacaEnum.MEDIA]!;
        const { dt } = PESOS_CENA[peso];

        const testar = (agente: AgenteMesa, ...dados: readonly number[]): string | null => {
            const { total } = rolarTeste(montarTeste(agente.calculado.testeMedo), ...dados);

            return avaliarTesteMedo({ resultado: total, dt });
        };

        expect(peso).toBe(PesoCenaEnum.PERTURBADORA);
        expect(dt).toBe(20);

        // 15 + 7, 13 + 7 e 14 + 7.
        expect(testar(artilheiro, 15, 3)).toBeNull();
        expect(testar(comandante, 13, 8)).toBeNull();
        expect(testar(bestial, 14)).toBeNull();

        // 6 + 7 = 13: faltam 7, e por isso é Medo, e não Trauma.
        expect(testar(engenheiro, 4, 6)).toBe("MEDO");

        engenheiro.por("marcasSanidade", {
            tipo: "MEDO", gatilho: "a criatura", peso, presente: true,
        });

        const { limiteGasto, testes } = engenheiro.calculado;

        expect([testes[PONTARIA].dados.total, testes[VIGOR].dados.total]).toEqual([2, 1]);
        expect(limiteGasto.total).toBe(9);
    });

    it("Iniciativa: 21, 19, 15, 10 e 7, e a Destreza 0 no fim", () => {
        const rolar = (
            { formula, rerolagens }: Iniciativa, dados: readonly number[],
            escolhidos: readonly number[] = [], novos: readonly number[] = [],
        ): number => {
            const rolada = rolarFormula(formula, ...dados);

            return usarDados(novos, (_, sortear) =>
                rerolarDados({ rolada, escolhidos, rerolagens }, sortear)).total;
        };

        const daCriatura = {
            formula: criatura.numeros.montarIniciativa(),
            rerolagens: criatura.numeros.contarRerolagens(),
        };
        const doBando = {
            formula: operativo.montarIniciativa(), rerolagens: operativo.contarRerolagens(),
        };

        // 4D6, e os Sentidos 2 trocam o 1 e o 2.
        const resultadoComandante = rolar(
            comandante.prepararIniciativa(), [6, 5, 1, 2], [2, 3], [6, 4],
        );

        // 5D6 da Destreza e 1D6 da Tática, com 3 trocas.
        const resultadoArtilheiro = rolar(
            artilheiro.prepararIniciativa(), [3, 3, 4, 2, 1, 1], [3, 4, 5], [3, 3, 3],
        );

        // 3D6. Ele poderia trocar 2 dados, e troca um.
        const resultadoBestial = rolar(bestial.prepararIniciativa(), [4, 4, 1], [2], [2]);

        const lerDestreza = ({ calculado }: AgenteMesa): number => calculado.atributos[DESTREZA];

        const ordem = ordenarRodada([
            {
                id: "engenheiro", ehJogador: true, destreza: lerDestreza(engenheiro),
                resultado: rolar(engenheiro.prepararIniciativa(), []),
            },
            {
                id: "comandante", ehJogador: true, destreza: lerDestreza(comandante),
                resultado: resultadoComandante,
            },
            {
                id: "artilheiro", ehJogador: true, destreza: lerDestreza(artilheiro),
                resultado: resultadoArtilheiro,
            },
            {
                id: "bestial", ehJogador: true, destreza: lerDestreza(bestial),
                resultado: resultadoBestial,
            },
            {
                id: "criatura", ehJogador: false, destreza: 3,
                resultado: rolar(daCriatura, [6, 5, 1], [2], [4]),
            },
            {
                id: "bando", ehJogador: false, destreza: operativo.categoria.atributo,
                resultado: rolar(doBando, [1, 3], [0], [4]),
            },
        ]);

        expect(ordem.map(({ id, resultado }) => [id, resultado])).toEqual([
            ["comandante", 21], ["artilheiro", 19], ["criatura", 15], ["bestial", 10],
            ["bando", 7], ["engenheiro", 0],
        ]);

        // O segundo turno da criatura cai logo depois do próximo a agir.
        const rodada = intercalarTurnos(ordem.map(({ id }) =>
            ({ id, turnos: id === "criatura" ? 2 : 1 })));

        expect(rodada.map(({ id }) => id)).toEqual([
            "comandante", "artilheiro", "criatura", "bestial", "criatura", "bando", "engenheiro",
        ]);
    });

    describe("1ª rodada", () => {
        it("o Comandante marca o alvo e liga a Análise Tática", () => {
            comandante.comecarTurno();

            // 2 + 3 de Energia.
            comandante.gastar(H.MARCAR_ALVO, H.ANALISE_TATICA);

            const { atributos } = comandante.calculado;
            const efeito = {
                efeito: H.ANALISE_TATICA, autor: { atributos, nivel: NIVEL },
            } as const;
            const { turnos } = new CalculadorEfeito(efeito).calcularDuracao();

            // Intelecto 6.
            expect(turnos).toBe(6);

            for (const agente of [comandante, artilheiro, bestial, engenheiro]) {
                agente.por("efeitos", { ...efeito, turnos });
            }

            comandante.terminarTurno();

            expect(comandante.barras.energia).toBe(34);
            expect(comandante.estado.gastoTurno).toBe(5);

            // Uma vez por cena: outro uso já não cabe.
            expect(comandante.estado.usos).toContainEqual(
                { id: H.ANALISE_TATICA, turno: 1, cena: 1 },
            );
            expect(avaliarUso({
                habilidade: H.ANALISE_TATICA, custo: 3, limiteGasto: 12, gastoTurno: 5,
                uso: { turno: 1, cena: 1 },
            })).toEqual({ repetidaNoTurno: true, repetidaNaCena: true, excesso: 0 });
        });

        it("o Artilheiro acerta um crítico de 72, e 70 passam", () => {
            artilheiro.comecarTurno();
            artilheiro.gastar(H.PISTOLEIRO, H.GOLPE_CRITICO);

            const ataque = artilheiro.prepararAtaque({
                usadas: [
                    { habilidade: H.PISTOLEIRO }, { habilidade: H.GOLPE_CRITICO },
                    { habilidade: H.MARCAR_ALVO },
                    { habilidade: H.ANALISE_TATICA, escolha: "VALOR" },
                ],
            }).calcularArma({ armaId: "item-0" });

            // 4 dados + 1 do alvo marcado + 1 da Análise. O 19 é crítico: 19 + 2 + 11.
            const teste = rolarTeste(
                montarTeste(ataque.teste, ataque.margemCritico), 19, 3, 8, 11, 2, 6,
            );

            expect([teste.critico, teste.total]).toEqual([true, 32]);

            // 2D8 + 2D6 + 24 + 2 × 5 do Pistoleiro, no máximo, e 10 do Fragmento.
            expect(ataque.danoCritico.map(({ dano }) => dano)).toEqual([62, 10]);

            // Os 12 que ele ignora cobrem os 10 de Balístico. Sobra a resistência a dano.
            expect(criatura.sofrer({
                partes: separarPartes(ataque.danoCritico), critico: true,
                resistenciaIgnorada: ataque.resistenciaIgnorada.total,
            })).toBe(70);
            expect(criatura.vida).toBe(207);

            // No crítico, o acúmulo entra sem teste.
            porCondicaoGolpe(ataque);
            artilheiro.terminarTurno();

            expect(criatura.lerCondicao(ENVENENADO)).toMatchObject({
                acumulos: 1, faces: 6, rodadasRestantes: 3,
            });
            expect(artilheiro.barras.energia).toBe(31);
        });

        it("a criatura sofre o veneno com a Fraqueza, erra as Garras e morde o Engenheiro", () => {
            // 4 + 17 da Fraqueza − 2.
            expect(sofrerCondicao(ENVENENADO, 4)).toBe(19);
            expect(criatura.vida).toBe(188);

            const { reacoes } = artilheiro.calculado;

            // 9 + 7 + 3 contra Esquivar 22.
            expect(rolarTeste(criatura.montarTeste(LUTA), 9, 4, 2, 7).total).toBe(19);
            expect(reacoes[ESQUIVAR].total).toBe(22);

            // 15 + 10 contra Bloquear 20.
            expect(rolarTeste(criatura.montarTeste(LUTA), 15, 1, 1, 3).total).toBe(25);
            expect(engenheiro.calculado.reacoes[BLOQUEAR].total).toBe(20);

            const { total } = rolarFormula(mordida.montarFormula(), 7, 5, 9);

            // 31 − 1 do Colete Leve.
            expect(engenheiro.sofrer([{ dano: total, tipo: FISICO }])).toMatchObject({
                passou: 30, vidaDepois: 23, lesao: null,
            });
            expect(engenheiro.calculado.machucado).toBe(true);

            // DT 10 + 7 + 6. Com o Medo, o Engenheiro rola 1D20 em vez de 2: 17 + 7.
            expect(criatura.numeros.calcularDt(LUTA)).toBe(23);
            expect(engenheiro.testar(VIGOR, 17).total).toBe(24);

            criatura.terminarTurno();
            expect(criatura.lerCondicao(ENVENENADO)?.rodadasRestantes).toBe(2);
        });

        it("o Bestial cura acima do máximo, erra e leva o Contra-Ataque", () => {
            bestial.comecarTurno();
            bestial.gastar(H.REGENERACAO);

            // 5D4 + 7, e tudo vira Vida extra, até 25.
            const cura = bestial.lerFormula(H.REGENERACAO);

            expect(escreverFormula(cura)).toBe("5D4 + 7");
            bestial.curar(rolarFormula(cura, 2, 3, 4, 1, 2).total);
            expect(bestial.barras).toMatchObject({ vida: 110, extra: 19 });

            bestial.gastar(H.GOLPE_CRITICO);

            const ataque = bestial.prepararAtaque({
                usadas: [
                    { habilidade: H.GOLPE_CRITICO }, { habilidade: H.MARCAR_ALVO },
                    { habilidade: H.ANALISE_TATICA, escolha: "DADO" },
                ],
            }).calcularArma({ armaId: "item-0" });

            // 3 dados + 1 do alvo marcado: 12 + 7 contra Defesa 26.
            const teste = rolarTeste(
                montarTeste(ataque.teste, ataque.margemCritico), 12, 5, 3, 9,
            );

            expect(teste.total).toBe(19);

            // A Luta 6 é o limite do Nível 7. 14 + 10 contra Bloquear 22.
            expect(criatura.numeros.podeContraAtacar()).toBe(true);
            expect(rolarTeste(criatura.montarTeste(LUTA), 14, 2, 6, 3).total).toBe(24);
            expect(bestial.calculado.reacoes[BLOQUEAR].total).toBe(22);

            // 3 + 5 + 8 = 16 − 3 = 13, e a Vida extra segura tudo.
            const { total } = rolarFormula(garras.montarFormula(), 3, 5);

            expect(bestial.sofrer([{ dano: total, tipo: FISICO }])).toMatchObject({
                passou: 13, daVidaExtra: 13,
            });
            bestial.terminarTurno();

            expect(bestial.barras).toEqual({ vida: 110, extra: 6, energia: 38 });
        });

        it("no segundo turno, a criatura regenera e carrega um golpe", () => {
            // 5 + 17 − 2.
            expect(sofrerCondicao(ENVENENADO, 5)).toBe(20);

            // Residual, por ter acertado no turno anterior: 10% de 277.
            const cura = criatura.numeros.calcularRegeneracao(RegeneracaoEnum.RESIDUAL, true);

            expect(cura).toBe(27);
            criatura.curar(cura);
            criatura.terminarTurno();

            expect(criatura.vida).toBe(195);
            expect(criatura.lerCondicao(ENVENENADO)?.rodadasRestantes).toBe(1);
        });

        it("o Bando atira quatro vezes, e as reações saem do resto do limite", () => {
            const atirar = (...dados: readonly number[]): number =>
                rolarTeste(operativo.montarTeste(true), ...dados).total;

            const fuzil = new CalculadorAtaqueNpc(OPERATIVO).montarFormula(ArmaNpcEnum.FUZIL)!;

            // 35 pontos − 8 dos dados.
            expect(escreverFormula(fuzil)).toBe("2D8 + 27");
            expect(bando.contarAtaques(vidaBando)).toBe(4);

            // 17 + 3 + 1 empata com Esquivar 21, e o empate acerta. A Guarda dá +2.
            expect(atirar(17, 6)).toBe(21);
            expect(comandante.calculado.reacoes[ESQUIVAR].total).toBe(21);
            comandante.gastar(H.GUARDA);

            const guarda = new CalculadorEfeito({
                efeito: H.GUARDA, reacao: ESQUIVAR,
                autor: { atributos: comandante.calculado.atributos, nivel: NIVEL },
            }).listarBonus();

            expect(guarda.map(({ valor }) => valor)).toEqual([2]);

            // 18 + 4 contra 21. 4 + 6 + 27 = 37 − 7 de Balístico.
            expect(atirar(18, 2)).toBe(22);
            expect(comandante.sofrer([
                { dano: rolarFormula(fuzil, 4, 6).total, tipo: BALISTICO },
            ])).toMatchObject({ passou: 30, vidaDepois: 14 });

            // 18 + 4 contra 22. 8 + 7 + 27 = 42 − 8 − (3 + 3) do Couro Grosso − (5 + 3) da Evasão.
            expect(atirar(18, 11)).toBe(22);

            const reducoes = [H.COURO_GROSSO, H.EVASAO]
                .map((habilidade) => artilheiro.lerNumero(habilidade));

            expect(reducoes).toEqual([6, 8]);
            artilheiro.gastar(H.COURO_GROSSO, H.EVASAO);
            expect(artilheiro.sofrer(
                [{ dano: rolarFormula(fuzil, 8, 7).total, tipo: BALISTICO }],
                { reducoes: reducoes[0] + reducoes[1] },
            )).toMatchObject({ passou: 20, vidaDepois: 67 });

            // 5 no turno e 4 em reações: o limite de 9 acabou.
            const { calculado, estado } = artilheiro;

            expect(estado.gastoTurno).toBe(9);
            expect(avaliarUso({
                habilidade: H.INTERFERENCIA_CALCULADA, custo: 2, gastoTurno: estado.gastoTurno,
                limiteGasto: calculado.limiteGasto.total,
            }).excesso).toBe(2);

            // 8 + 4 contra Bloquear 20.
            expect(atirar(4, 8)).toBe(12);
        });

        it("a granada do Engenheiro pega três, e o Bando quebra", () => {
            engenheiro.comecarTurno();
            engenheiro.gastar(H.FISICA_APLICADA);

            const { condicoes, explosivo, teste } = engenheiro.prepararAtaque({
                usadas: [
                    { habilidade: H.FISICA_APLICADA },
                    { habilidade: H.ANALISE_TATICA, escolha: "VALOR" },
                ],
            }).calcularExplosivo({ explosivoId: "item-2" });

            // Intelecto 4 dados − 1 do Medo + 1 da Análise; 13 + 7 + 2 da Aerodinâmica.
            expect(teste.atributo).toBe(INTELECTO);
            expect(rolarTeste(montarTeste(teste), 13, 2, 7, 5).total).toBe(22);
            expect(condicoes).toEqual([]);

            // A Destreza dos três: 13; 22, que empata e não escapa; e um 20 natural, 25.
            const desviar = operativo.montarTeste(false);

            expect([10, 19, 20].map((dado) => rolarTeste(desviar, dado).total))
                .toEqual([13, 22, 25]);

            // 5D12 + 36 = 67: 33 Físico[Perfuração] e 34 Explosão.
            const dano = explosivo.dano!;
            const danos = repartirDano(rolarFormula(dano.formula, 3, 8, 6, 10, 4).total, dano);

            expect(danos.map((parte) => parte.dano)).toEqual([33, 34]);

            const partes = separarPartes(danos);
            const protecao = operativo.obterProtecao();

            // 67 − 3 de Físico. Na metade, 33 − 3.
            const inteiro = new CalculadorDano({ partes }, protecao).total;
            const metade = new CalculadorDano({ partes, metades: 1 }, protecao).total;

            expect([inteiro, metade]).toEqual([64, 30]);

            vidaBando = bando.sofrerDano(vidaBando, inteiro, 2);
            vidaBando = bando.sofrerDano(vidaBando, metade);
            engenheiro.mudar(alterarItem("escolhas.itens", "item-2", { quantidade: 2 }));
            engenheiro.terminarTurno();

            // 260 − 128 − 30. Com 102, 2 dos 4 continuam de pé.
            expect(vidaBando).toBe(102);
            expect([bando.contarDePe(vidaBando), bando.quebrou(vidaBando)]).toEqual([2, true]);
        });

        it("as barras no fim da rodada", () => {
            expect([artilheiro, engenheiro, comandante, bestial].map(({ barras }) => barras))
                .toEqual([
                    { vida: 67, extra: 0, energia: 27 },
                    { vida: 23, extra: 0, energia: 40 },
                    { vida: 14, extra: 0, energia: 32 },
                    { vida: 110, extra: 6, energia: 38 },
                ]);
            expect(criatura.vida).toBe(195);
        });
    });

    describe("2ª rodada", () => {
        it("o Comandante atordoa a criatura, e o limite dela segura 10 de 16", () => {
            comandante.comecarTurno();
            expect(comandante.estado.gastoTurno).toBe(0);
            comandante.gastar(H.MARCAR_ALVO);

            const ataque = comandante.prepararAtaque({
                usadas: [{ habilidade: H.ANALISE_TATICA, escolha: "VALOR" }],
            }).calcularArma({ armaId: "item-0" });

            // 2 dados + 1 da Análise: 18 + 7 + 2 da Mira Dot.
            expect(rolarTeste(montarTeste(ataque.teste), 18, 4, 9).total).toBe(27);

            // 5 + 2 + 6 + 3 = 16. As resistências somam 12, e o limite é 3 + 7.
            expect(criatura.sofrer({
                partes: separarPartes(rolarDano(ataque, [5, 2, 6])),
                resistenciaIgnorada: ataque.resistenciaIgnorada.total,
            })).toBe(6);

            // DT 10 + 7 + 2 × 6 + 2 da Atordoante, contra 12 + 7 + 1.
            expect(ataque.condicoes[0]).toMatchObject({ condicao: ATORDOADO, dt: 31 });
            expect(rolarTeste(criatura.montarTeste(VIGOR), 12, 6).total).toBe(20);
            porCondicaoGolpe(ataque);
            comandante.terminarTurno();

            expect(criatura.vida).toBe(189);
            expect(comandante.barras.energia).toBe(30);
        });

        it("o Artilheiro põe o segundo acúmulo de veneno", () => {
            artilheiro.comecarTurno();
            artilheiro.gastar(H.PISTOLEIRO);

            const ataque = artilheiro.prepararAtaque({
                usadas: [
                    { habilidade: H.PISTOLEIRO }, { habilidade: H.MARCAR_ALVO },
                    { habilidade: H.ANALISE_TATICA, escolha: "DADO" },
                ],
            }).calcularArma({ armaId: "item-0" });

            // 16 + 11.
            expect(rolarTeste(montarTeste(ataque.teste), 16, 2, 9, 4, 11).total).toBe(27);

            // Desta vez, a Análise dá mais 1D8, o dado de agora da Pistola.
            expect(escreverFormula(ataque.dano.formula)).toBe("3D8 + 2D6 + 34");

            // 54 + 7 do Fragmento − 2.
            expect(criatura.sofrer({
                partes: separarPartes(rolarDano(ataque, [5, 3, 4, 2, 6], [7])),
                resistenciaIgnorada: ataque.resistenciaIgnorada.total,
            })).toBe(59);

            // DT 10 + 7 + 2 × 2 + 2 da Tóxica. Atordoada, ela rola 1D20 em vez de 2: 9 + 8.
            expect(ataque.condicoes[0].dt).toBe(23);
            expect(rolarTeste(criatura.montarTeste(VIGOR), 9).total).toBe(17);
            porCondicaoGolpe(ataque);
            artilheiro.terminarTurno();

            expect(criatura.vida).toBe(130);
            expect(criatura.lerCondicao(ENVENENADO)).toMatchObject({
                acumulos: 2, rodadasRestantes: 3,
            });
            expect(artilheiro.barras.energia).toBe(25);
        });

        it("o golpe carregado derruba o Engenheiro com uma lesão Leve", () => {
            // 3 + 4 + 17 − 2: a Fraqueza e a resistência entram uma vez, e não por acúmulo.
            expect(sofrerCondicao(ENVENENADO, 3, 4)).toBe(22);
            expect(criatura.vida).toBe(108);
            expect(estaMachucada(criatura.vida, criatura.numeros.calcularVida())).toBe(true);

            // Atordoada, 3 dados: 14 + 10. Bloquear 20 + 3 da Interferência Calculada não basta.
            comandante.gastar(H.INTERFERENCIA_CALCULADA);

            const [ajuda] = new CalculadorEfeito({
                efeito: H.INTERFERENCIA_CALCULADA,
                autor: { atributos: comandante.calculado.atributos, nivel: NIVEL },
            }).listarBonus();

            expect(rolarTeste(criatura.montarTeste(LUTA), 14, 3, 8).total).toBe(24);
            expect(engenheiro.calculado.reacoes[BLOQUEAR].total + ajuda.valor).toBe(23);

            // 33 + 26 = 59 − 1 = 58, e a Vida máxima é 53.
            const { total } = rolarFormula(esmagar.montarFormula(), 5, 8, 6, 4, 7, 3);
            const golpe = engenheiro.sofrer([{ dano: total, tipo: FISICO }]);

            expect(golpe).toMatchObject({ passou: 58, vidaDepois: 0, lesao: GrauLesaoEnum.LEVE });

            const dt = new CalculadorMorrendo({ lesao: golpe.lesao }).calcularDtInicial();

            // 5 + 5 da lesão Leve.
            expect(dt).toBe(10);

            engenheiro.por("condicoes", { condicao: MORRENDO });
            engenheiro.por("lesoes", { atributo: VIGOR, grau: GrauLesaoEnum.LEVE });
            engenheiro.mudar(definirEstado("dtMorrendo", dt));

            // Inconsciente e, com isso, Vulnerável: 17 − 5, sem reação.
            const { defesa, restricoes, testes } = engenheiro.calculado;

            expect(defesa.total).toBe(12);
            expect(restricoes).toMatchObject({ reacoes: [], podeAtacar: false });

            // Vigor: 2 dados − 1 do Medo − 1 da lesão.
            expect(testes[VIGOR].dados.total).toBe(0);
        });

        it("o Grito pega três: um passa com metade, e o Artilheiro fica Abalado", () => {
            // Vontade 3 dados − 1 do Atordoado: 11 + 7 + 2.
            expect(rolarTeste(criatura.montarTeste(VONTADE), 11, 4).total).toBe(20);
            expect(grito.temCritico()).toBe(false);

            const { total } = rolarFormula(grito.montarFormula(), 6, 4);
            const partes = [{ dano: total, tipo: MENTAL }];

            expect(total).toBe(16);

            // 21: metade, e a resistência a Físico e a Balístico não vale.
            expect(comandante.testar(VONTADE, 14, 2).total).toBe(21);
            expect(comandante.sofrer(partes, { metades: 1 })).toMatchObject({
                passou: 8, vidaDepois: 6,
            });

            // 16: o golpe inteiro − 2 do Revestimento Cognitivo.
            expect(artilheiro.testar(VONTADE, 5, 9).total).toBe(16);
            expect(artilheiro.sofrer(partes)).toMatchObject({ passou: 14, vidaDepois: 53 });

            // 13: os 6 de Vida extra saem antes.
            expect(bestial.testar(VONTADE, 6).total).toBe(13);
            expect(bestial.sofrer(partes)).toMatchObject({
                passou: 16, daVidaExtra: 6, vidaDepois: 100,
            });

            // DT 10 + 7 + 5. O Artilheiro tira 19, e o Bestial empata e resiste.
            expect(criatura.numeros.calcularDt(VONTADE)).toBe(22);
            expect(artilheiro.testar(VONTADE, 8, 12).total).toBe(19);
            expect(bestial.testar(VONTADE, 15).total).toBe(22);
            artilheiro.por("condicoes", { condicao: ABALADO, turnos: 1 });
            expect(artilheiro.calculado.testes[VONTADE].dados.total).toBe(1);
            expect(artilheiro.calculado.testes[PONTARIA].dados.total).toBe(4);

            criatura.terminarTurno();
            expect(criatura.lerCondicao(ATORDOADO)).toBeUndefined();
        });

        it("o Bestial rerola os dados baixos, sangra a criatura e se cura", () => {
            bestial.comecarTurno();
            bestial.gastar(H.GOLPE_CERTEIRO);

            const ataque = bestial.prepararAtaque({
                usadas: [
                    { habilidade: H.GOLPE_CERTEIRO }, { habilidade: H.MARCAR_ALVO },
                    { habilidade: H.ANALISE_TATICA, escolha: "VALOR" },
                ],
            }).calcularArma({ armaId: "item-0" });

            // 19 + 7 iguala a Defesa 26, e acerta.
            expect(rolarTeste(montarTeste(ataque.teste), 19, 2, 6, 11, 8).total).toBe(26);

            // 2D10 + 2D8 + 22. O 2 e o 3 não passam da metade da Força e viram 8 e 5.
            const rolada = rolarFormula(ataque.dano.formula, 2, 9, 3, 7);
            const { total } = usarDados([8, 5], (rolador) => rolador.rerolarDadoFormula(
                rolador.rerolarDadoFormula(rolada, 0), 2,
            ));

            expect(total).toBe(51);

            // 8 de Corte + 2 de dano: justo o limite de 10.
            expect(criatura.sofrer({
                partes: separarPartes(repartirDano(total, ataque.dano)),
            })).toBe(41);
            expect(criatura.vida).toBe(67);

            // DT 10 + 7 + 2 × 6, com a Força no lugar do Intelecto.
            expect(ataque.condicoes[0]).toMatchObject({
                condicao: SANGRAMENTO, dt: 29, maximoAcumulos: 6,
            });
            expect(rolarTeste(criatura.montarTeste(VIGOR), 10, 13).total).toBe(21);
            porCondicaoGolpe(ataque);

            // Cada acerto corpo a corpo dá 1 de Fúria.
            bestial.mudar(...somarEstado("furia", 1));

            // 19 + 7 = 26: 10 enchem a Vida, e 16 viram Vida extra.
            const cura = bestial.lerFormula(H.REGENERACAO);

            bestial.gastar(H.REGENERACAO);
            bestial.curar(rolarFormula(cura, 4, 4, 3, 4, 4).total);
            bestial.terminarTurno();

            expect(bestial.barras).toEqual({ vida: 110, extra: 16, energia: 34 });
        });

        it("a criatura sofre as duas condições e devolve um crítico", () => {
            // 3 + 17 − 2, e o Sangramento à parte: 6 − 2.
            expect(sofrerCondicao(ENVENENADO, 1, 2)).toBe(18);
            expect(sofrerCondicao(SANGRAMENTO, 6)).toBe(4);
            criatura.curar(criatura.numeros.calcularRegeneracao(RegeneracaoEnum.RESIDUAL, true));

            // 67 − 18 − 4 + 27.
            expect(criatura.vida).toBe(72);

            const teste = rolarTeste(criatura.montarTeste(LUTA), 20, 5, 1, 9);

            expect([teste.critico, teste.total]).toEqual([true, 32]);

            // 3 × 10 + 10 = 40 − 3. A Vida extra segura 16.
            const dano = calcularMaximo(mordida.montarFormula());

            expect(bestial.sofrer([{ dano, tipo: FISICO }])).toMatchObject({
                passou: 37, daVidaExtra: 16, vidaDepois: 89, lesao: null,
            });
            bestial.por("condicoes", {
                condicao: SANGRAMENTO, acumulos: 1, faces: 6, turnos: 3,
            });

            // 8 + 10 contra Esquivar 21.
            expect(rolarTeste(criatura.montarTeste(LUTA), 8, 1, 3, 2).total).toBe(18);
            criatura.terminarTurno();
        });

        it("o Engenheiro resiste ao primeiro teste de Morrendo", () => {
            engenheiro.comecarTurno();

            const morrendo = new CalculadorMorrendo({ lesao: GrauLesaoEnum.LEVE });

            // Com 0 dados, 2D20 e vale o pior: 9 + 7 contra DT 10.
            const teste = engenheiro.testar(VIGOR, 9, 15);

            expect(teste.total).toBe(16);
            expect(morrendo.avaliarTeste(1, teste)).toBe("RESISTE");
            expect(morrendo.calcularDt(2)).toBe(15);
            engenheiro.mudar(definirEstado("dtMorrendo", morrendo.calcularDt(2)));
            engenheiro.terminarTurno();
        });

        it("as barras no fim da rodada", () => {
            expect([artilheiro, engenheiro, comandante, bestial].map(({ barras }) => barras))
                .toEqual([
                    { vida: 53, extra: 0, energia: 25 },
                    { vida: 0, extra: 0, energia: 40 },
                    { vida: 6, extra: 0, energia: 28 },
                    { vida: 89, extra: 0, energia: 34 },
                ]);
            expect(criatura.vida).toBe(72);
        });
    });

    describe("3ª rodada e o fim", () => {
        it("o Comandante estabiliza o Engenheiro", () => {
            comandante.comecarTurno();

            // 11 + 7 contra a DT 15 em que ele está.
            expect(comandante.testar(MEDICINA, 5, 11).total).toBe(18);

            const queda = engenheiro.estado.condicoes
                .find(({ condicao }) => condicao === MORRENDO)!;

            engenheiro.mudar({ tipo: "TIRAR", parte: "estado.condicoes", id: queda.id });
            comandante.gastar(H.MARCAR_ALVO);
            comandante.terminarTurno();

            expect(engenheiro.calculado.defesa.total).toBe(17);

            // Se ele cair de novo nesta cena, a DT continua de onde parou.
            expect(new CalculadorMorrendo({
                proximaDt: engenheiro.estado.dtMorrendo ?? undefined,
            }).calcularDtInicial()).toBe(15);
        });

        it("outro crítico deixa a criatura com 2, e o veneno a mata", () => {
            artilheiro.comecarTurno();
            artilheiro.gastar(H.PISTOLEIRO, H.GOLPE_CRITICO);

            const ataque = artilheiro.prepararAtaque({
                usadas: [
                    { habilidade: H.PISTOLEIRO }, { habilidade: H.GOLPE_CRITICO },
                    { habilidade: H.MARCAR_ALVO },
                    { habilidade: H.ANALISE_TATICA, escolha: "VALOR" },
                ],
            }).calcularArma({ armaId: "item-0" });

            const teste = rolarTeste(
                montarTeste(ataque.teste, ataque.margemCritico), 4, 20, 8, 1, 2, 6,
            );

            expect([teste.critico, teste.total]).toEqual([true, 33]);
            expect(criatura.sofrer({
                partes: separarPartes(ataque.danoCritico), critico: true,
                resistenciaIgnorada: ataque.resistenciaIgnorada.total,
            })).toBe(70);
            expect(criatura.vida).toBe(2);

            // O máximo é o Intelecto 2: o prazo volta a 3, e os acúmulos não sobem.
            porCondicaoGolpe(ataque);
            expect(criatura.lerCondicao(ENVENENADO)).toMatchObject({
                acumulos: 2, rodadasRestantes: 3,
            });

            artilheiro.terminarTurno();
            expect(artilheiro.estado.condicoes).toEqual([]);
            expect(artilheiro.barras.energia).toBe(20);

            // A Análise durava 6 turnos, e 3 já começaram.
            expect(artilheiro.estado.efeitos.map(({ turnos }) => turnos)).toEqual([3]);

            // 1 + 1 + 17 − 2.
            expect(sofrerCondicao(ENVENENADO, 1, 1)).toBe(17);
            expect(criatura.vida).toBe(0);
        });

        it("o Sangramento do Bestial ainda dura três turnos", () => {
            const vidas = [5, 1, 4].map((dado) => {
                bestial.comecarTurno();

                const [{ acumulos = 0, faces = 0 }] = bestial.estado.condicoes;
                const formula = { dados: [{ quantidade: acumulos, faces }], fixo: 0 };

                bestial.sofrer([{ dano: rolarFormula(formula, dado).total, tipo: FISICO }]);
                bestial.terminarTurno();

                return bestial.barras.vida;
            });

            // 5 − 3, 1 − 3, que não cura, e 4 − 3.
            expect(vidas).toEqual([87, 87, 86]);
            expect(bestial.estado.condicoes).toEqual([]);
        });

        it("o fragmento sai no Módulo V, e uma Bandagem cura o Comandante", () => {
            // 15 + 7 contra DT 15 + 7.
            const { critico, total } = comandante.testar(INTELECTO, 15, 6, 2, 9);

            expect(total).toBe(22);
            expect(extrairFragmento({ critico, nivelCriatura: NIVEL, resultado: total }))
                .toBe(ModuloFragmentoEnum.V);
            expect(criatura.numeros.obterModuloFragmento()).toBe(ModuloFragmentoEnum.V);

            const cura = new CalculadorCura(ItemEnum.BANDAGEM, artilheiro.calculado).calcular();

            comandante.curar(rolarFormula(cura, 6, 5).total);
            artilheiro.mudar(alterarItem("escolhas.itens", "item-4", { quantidade: 2 }));

            expect(comandante.barras.vida).toBe(17);
        });

        it("o descanso médio encerra a cena e devolve Vida e Energia", () => {
            const agentes = [artilheiro, engenheiro, comandante, bestial];

            for (const agente of agentes) {
                agente.mudar(
                    ...new AplicadorDescanso(agente.ficha, { tipo: DescansoEnum.MEDIO })
                        .listarMudancas(),
                );

                expect(agente.estado).toMatchObject({
                    usos: [], efeitos: [], condicoes: [], furia: 0, vidaExtra: 0, gastoTurno: 0,
                    emTurno: false, dtMorrendo: null,
                });
            }

            // Vida: 53 + 3 × 3 + 7, 0 + 16, 17 − 3 + 7 e 86 + 22. Energia: 4 × 9, até a máxima.
            expect(agentes.map(({ calculado }) => [calculado.vidaAtual, calculado.energiaAtual]))
                .toEqual([[69, 36], [16, 41], [21, 39], [108, 43]]);

            // O Medo só sai na Base, e a lesão não sai nunca.
            expect(engenheiro.estado.marcasSanidade).toHaveLength(1);
            expect(engenheiro.estado.lesoes).toHaveLength(1);
        });
    });
});
