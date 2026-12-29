import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import {
    CalculadorAtaqueCriatura, CalculadorCaca, CalculadorCriatura, CalculadorResistencias, lerFase,
} from "../criatura";
import {
    AlcanceEnum, ArmaNpcEnum, AtributoEnum, CategoriaNpcEnum, CondicaoEnum, JeitoCacaEnum,
    SubtipoDanoEnum, TenacidadeEnum, TipoDanoEnum,
} from "../enums";
import { CalculadorAtaqueNpc, CalculadorBando, CalculadorNpc } from "../npc";
import {
    criarBandoVazio, criarCriaturaVazia, criarNpcVazio, type FichaBando, type FichaCriatura,
    type FichaNpc,
} from "./fichas-ameacas";
import { PADRAO_BANDO, PADRAO_CRIATURA, PADRAO_NPC } from "./padroes";
import { PreparadorFicha } from "./preparador-ficha";

const { DESTREZA, FORCA, INTELECTO, LUTA, MEDICINA, PONTARIA, SENTIDOS, SOCIAL, VIGOR, VONTADE } =
    AtributoEnum;

const { BALISTICO, EXPLOSAO, FISICO, MENTAL, QUIMICO } = TipoDanoEnum;

const prepararCriatura = (ficha: unknown) => new PreparadorFicha(PADRAO_CRIATURA).preparar(ficha);
const prepararNpc = (ficha: unknown) => new PreparadorFicha(PADRAO_NPC).preparar(ficha);
const prepararBando = (ficha: unknown) => new PreparadorFicha(PADRAO_BANDO).preparar(ficha);

// Guia: "Exemplo de Ficha Completa". É a Estátua, uma adaptação de SCP.
const ESTATUA: FichaCriatura = {
    ...criarCriaturaVazia(),
    nivel: 5,
    efetivo: 5,
    atributos: criarAtributos({
        [FORCA]: 5, [DESTREZA]: 6, [LUTA]: 6, [PONTARIA]: 0, [VIGOR]: 4, [INTELECTO]: 2,
        [MEDICINA]: 0, [SENTIDOS]: 5, [SOCIAL]: 0, [VONTADE]: 4,
    }),
    resistencias: [FISICO, BALISTICO, QUIMICO].map((tipo) => ({ tipo, valor: 8 })),
    fraquezas: [{ tipo: EXPLOSAO, valor: 15 }],
    ataques: [
        { id: "pancada", bases: 1, dados: [{ quantidade: 2, faces: 10 }] },
        {
            id: "esmagamento", bases: 2, dados: [{ quantidade: 3, faces: 12 }],
            condicao: { condicao: CondicaoEnum.IMOBILIZADO },
        },
    ],
    deslocamento: 14,
    jeito: JeitoCacaEnum.EMBOSCADORA,
    vidaAtual: 825,
};

/** A ficha depois de guardada e lida de novo. */
const guardar = (ficha: unknown): unknown => JSON.parse(JSON.stringify(ficha));

describe("criatura", () => {
    it("a Estátua passa sem aviso e sai com os números do Guia", () => {
        const { ficha, problemas, trocas } = prepararCriatura(guardar(ESTATUA));

        expect(ficha).toEqual(ESTATUA);
        expect(problemas).toEqual([]);
        expect(trocas).toEqual([]);

        const pronta = ficha!;
        const criatura = new CalculadorCriatura(pronta);

        expect(criatura.calcularVd()).toBe(25);
        expect(criatura.calcularVida()).toBe(825);
        expect(criatura.obterDefesa()).toBe(24);
        expect(criatura.podeContraAtacar()).toBe(true);
        expect(criatura.calcularDt(FORCA)).toBe(20);
        expect(criatura.calcularDt(DESTREZA)).toBe(21);
        expect(criatura.montarTeste(LUTA)).toEqual({ dados: 4, valorFixo: 8 });
        expect(criatura.montarIniciativa().dados).toEqual([{ quantidade: 6, faces: 6 }]);
        expect(criatura.contarRerolagens()).toBe(5);

        const resistencias = new CalculadorResistencias(pronta.nivel, pronta);

        expect(resistencias.calcularCusto()).toBe(24);
        expect(resistencias.calcularPontos()).toBe(25);

        const formulas = pronta.ataques.map((ataque) =>
            new CalculadorAtaqueCriatura(pronta, ataque).montarFormula());

        expect(formulas).toEqual([
            { dados: [{ quantidade: 2, faces: 10 }], fixo: 10 },
            { dados: [{ quantidade: 3, faces: 12 }], fixo: 12 },
        ]);
    });

    it("a caça e as fases também saem da ficha", () => {
        const { deslocamento, fases, vidaAtual } = ESTATUA;
        const cacadora = new CalculadorCaca({ deslocamento, jeito: ESTATUA.jeito! });

        // Emboscadora: com 1 no D6, ela some.
        expect(cacadora.calcularPasso({ numero: 1, dado: 1 })).toBe(0);

        const maxima = new CalculadorCriatura(ESTATUA).calcularVida();

        expect(lerFase({ atual: vidaAtual, fases, maxima }))
            .toEqual({ numero: 1, atual: 825, maxima: 825 });
    });

    it("a ficha vazia está no formato, e só falta a Fraqueza", () => {
        const { ficha, problemas } = prepararCriatura(criarCriaturaVazia());

        expect(ficha).toEqual(criarCriaturaVazia());
        expect(problemas).toEqual([{
            lugar: "fraquezas", texto: "Falta a Fraqueza obrigatória.", tipo: "regra",
        }]);
    });

    it("completa o que faltou e recusa o que está errado", () => {
        const { ataques, cadencia, formato, imunidades, ...resto } = ESTATUA;

        expect([formato, cadencia, imunidades]).toEqual([1, "SINGULAR", []]);
        expect(prepararCriatura(resto).ficha).toEqual({ ...ESTATUA, ataques: [] });

        const { ficha, problemas } = prepararCriatura({
            ...ESTATUA, nivel: "5", nome: "x", ataques: [ataques[0], { ...ataques[1], bases: 0 }],
        });

        expect(ficha).toBeNull();
        expect(problemas.map(({ lugar }) => lugar)).toEqual(["nome", "nivel", "ataques[1].bases"]);
    });

    it("a de um formato mais novo é recusada", () => {
        expect(prepararCriatura({ ...ESTATUA, formato: 2 }).problemas[0].lugar).toBe("formato");
    });

    it("o que não segue o Guia só avisa, cada coisa no lugar dela", () => {
        const { ficha, problemas } = prepararCriatura({
            ...ESTATUA,
            nivel: 21,
            efetivo: 0,
            tenacidade: TenacidadeEnum.ABSOLUTA,
            multiplicador: 2,
            atributos: { ...ESTATUA.atributos, [LUTA]: 11 },
            imunidades: [
                { tipo: MENTAL }, { tipo: QUIMICO, subtipo: SubtipoDanoEnum.FOGO },
                { tipo: EXPLOSAO },
            ],
            ataques: [{
                ...ESTATUA.ataques[1], area: AlcanceEnum.CURTO,
                dados: [{ quantidade: 1, faces: 7 }],
            }],
        });

        expect(ficha).not.toBeNull();
        expect(problemas.every(({ tipo }) => tipo === "regra")).toBe(true);

        expect(new Set(problemas.map(({ lugar }) => lugar))).toEqual(new Set([
            "nivel", "efetivo", "atributos", "tenacidade", "resistencias", "fraquezas", "ataques[0]",
        ]));
    });
});

// Guia: "Ataques e Equipamentos de NPC", "Exemplo". É a Veterana de Nível 7, com uma pistola.
const VETERANA: FichaNpc = {
    ...criarNpcVazio(),
    categoria: CategoriaNpcEnum.VETERANO,
    nivel: 7,
    ataques: [{ id: "pistola", arma: ArmaNpcEnum.PISTOLA }],
    vidaAtual: 85,
};

describe("NPC", () => {
    it("a Veterana do Guia passa sem aviso e sai com os números dele", () => {
        const { ficha, problemas } = prepararNpc(guardar(VETERANA));

        expect(ficha).toEqual(VETERANA);
        expect(problemas).toEqual([]);

        const npc = new CalculadorNpc(ficha!);

        expect([npc.calcularVida(), npc.calcularDefesa(), npc.calcularDt()]).toEqual([85, 20, 23]);

        const [ataque] = ficha!.ataques;

        expect(new CalculadorAtaqueNpc(ficha!).montarFormula(ataque.arma, ataque)).toEqual({
            dados: [{ quantidade: 1, faces: 8 }, { quantidade: 2, faces: 6 }], fixo: 35,
        });
    });

    it("avisa do Nível, da condição sem dado e da arma que a Categoria não usa", () => {
        const { problemas } = prepararNpc({
            ...VETERANA,
            categoria: CategoriaNpcEnum.CIVIL,
            nivel: 21,
            ataques: [
                { ...VETERANA.ataques[0], condicao: { condicao: CondicaoEnum.SANGRAMENTO } },
                { id: "rifle", arma: ArmaNpcEnum.RIFLE },
            ],
        });

        expect(problemas.map(({ lugar, texto }) => `${lugar}: ${texto}`)).toEqual([
            "nivel: O Nível vai de 0 a 20.",
            "ataques[0]: Falta o dado de Sangramento.",
            "ataques[1]: A Categoria Civil não usa esta arma.",
        ]);
    });
});

// Guia: "Bando". São os oito Operativos de Nível 7.
const SEGURANCAS: FichaBando = {
    ...criarBandoVazio(),
    membros: 8,
    membro: {
        categoria: CategoriaNpcEnum.OPERATIVO,
        nivel: 7,
        ataques: [{ id: "pistola", arma: ArmaNpcEnum.PISTOLA }],
    },
    vidaAtual: 560,
};

describe("Bando", () => {
    it("o do Guia passa sem aviso: 680 de Vida, e com 560 restam 7 de pé", () => {
        const { ficha, problemas } = prepararBando(guardar(SEGURANCAS));

        expect(ficha).toEqual(SEGURANCAS);
        expect(problemas).toEqual([]);

        const bando = new CalculadorBando(ficha!);

        expect(bando.calcularVida()).toBe(680);
        expect(bando.contarDePe(ficha!.vidaAtual)).toBe(7);
    });

    it("completa o NPC que se repete, e o aviso dele diz onde está", () => {
        const { nivel } = SEGURANCAS.membro;

        expect(prepararBando({ ...SEGURANCAS, membro: { nivel } }).ficha?.membro)
            .toEqual({ ...SEGURANCAS.membro, ataques: [] });

        const { problemas } = prepararBando({
            ...SEGURANCAS, membro: { ...SEGURANCAS.membro, nivel: 30 },
        });

        expect(problemas).toEqual([{
            lugar: "membro.nivel", texto: "O Nível vai de 0 a 20.", tipo: "regra",
        }]);
    });
});

it("o que falta resolver vira aviso nas três fichas do Mestre", () => {
    const paraResolver = [{ id: "a", lugar: "ataques", nome: "Rede", motivo: "saiu do jogo." }];
    const aviso = { lugar: "ataques", texto: "Rede: saiu do jogo.", tipo: "regra" };

    expect(prepararCriatura({ ...ESTATUA, paraResolver }).problemas).toEqual([aviso]);
    expect(prepararNpc({ ...VETERANA, paraResolver }).problemas).toEqual([aviso]);
    expect(prepararBando({ ...SEGURANCAS, paraResolver }).problemas).toEqual([aviso]);
});
