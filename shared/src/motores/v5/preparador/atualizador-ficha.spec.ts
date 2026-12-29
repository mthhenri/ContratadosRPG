import { describe, expect, it } from "vitest";

import { guardarFichaDeProva } from "../_livro/ficha-guardada";
import { FICHAS_DE_PROVA } from "../_livro/fichas-de-prova";
import { HabilidadeEnum, ItemEnum } from "../enums";
import { CalculadorFicha } from "../ficha";
import type { AgenteFichaDto as Ficha, AgenteItemDto as Item } from "../gravacao";
import { ATUALIZACOES_AGENTE } from "./atualizacoes-agente";
import {
    ATUALIZACOES_BANDO, ATUALIZACOES_CRIATURA, ATUALIZACOES_NPC,
} from "./atualizacoes-ameacas";
import { AtualizadorFicha, type Atualizacao, type FichaAntiga } from "./atualizador-ficha";
import { ehObjeto } from "./conferencia";
import { completarFicha } from "./ficha-vazia";
import { FICHA } from "./formato-ficha";
import { LeitorFicha } from "./leitor-ficha";
import { PADRAO_AGENTE } from "./padroes";
import { PreparadorFicha, type PadraoFicha } from "./preparador-ficha";

// Uma lista de prova, com três formatos. No primeiro, a faca se chamava FACA_VELHA, e a cor era
// `tom`. No segundo, ainda havia a habilidade ANTIGA.

/** Troca uma lista das escolhas. Se ela não estiver como se espera, a ficha volta como veio. */
function trocarLista(
    ficha: FichaAntiga, campo: string, trocar: (lista: readonly unknown[]) => readonly unknown[],
): FichaAntiga {
    const { escolhas } = ficha;

    if (!ehObjeto(escolhas)) return ficha;

    const elementos = escolhas[campo];

    if (!Array.isArray(elementos)) return ficha;

    return { ...ficha, escolhas: { ...escolhas, [campo]: trocar(elementos) } };
}

const RENOMEAR: Atualizacao = {
    formato: 2,
    aplicar: ({ tom, ...ficha }) => ({
        ficha: trocarLista(
            tom === undefined ? ficha : { ...ficha, cor: tom }, "itens",
            (itens) => itens.map((item) => (ehObjeto(item) && item["item"] === "FACA_VELHA"
                ? { ...item, item: ItemEnum.ARMA_MEDIANA } : item)),
        ),
        trocas: [{ lugar: "escolhas.itens", texto: "Faca velha agora é Arma mediana." }],
    }),
};

const ehAntiga = (habilidade: unknown): boolean =>
    ehObjeto(habilidade) && habilidade["habilidade"] === "ANTIGA";

const TIRAR: Atualizacao = {
    formato: 3,
    aplicar: (ficha) => {
        const nova = trocarLista(ficha, "habilidades",
            (habilidades) => habilidades.filter((habilidade) => !ehAntiga(habilidade)));

        const tinha = JSON.stringify(nova) !== JSON.stringify(ficha);

        return {
            ficha: nova,
            perdidas: tinha ? [{
                lugar: "escolhas.habilidades",
                nome: "Habilidade Antiga",
                motivo: "saiu do jogo. Escolha outra do mesmo Nível.",
            }] : [],
        };
    },
};

const ATUALIZADOR = new AtualizadorFicha([RENOMEAR, TIRAR]);

// O padrão do agente, como se o formato de hoje fosse o 3.
const PADRAO_PROVA: PadraoFicha<Ficha> = {
    ...PADRAO_AGENTE,
    atualizador: ATUALIZADOR,
    formato: {
        listarProblemas: (ficha, lugar) => FICHA.listarProblemas(
            ehObjeto(ficha) && ficha["formato"] === 3 ? { ...ficha, formato: 1 } : ficha, lugar,
        ),
    },
};

const preparar = (ficha: unknown) => new PreparadorFicha(PADRAO_PROVA).preparar(ficha);

const PROVA = guardarFichaDeProva(FICHAS_DE_PROVA[0]);

const FACA: Item = {
    id: "faca", item: ItemEnum.ARMA_MEDIANA, quantidade: 1, modificacoes: {}, emUso: true,
};

const HOJE: Ficha = {
    ...PROVA,
    formato: 3,
    cor: "#aabbcc",
    escolhas: { ...PROVA.escolhas, itens: [...PROVA.escolhas.itens, FACA] },
};

/** A mesma ficha, como ela seria no formato 1. */
function criarPrimeira(): FichaAntiga {
    const { formato, cor, ...resto } = HOJE;

    expect(formato).toBe(3);

    return {
        ...resto,
        tom: cor,
        escolhas: {
            ...HOJE.escolhas,
            itens: [...PROVA.escolhas.itens, { ...FACA, item: "FACA_VELHA" }],
        },
    };
}

/** Uma ficha do formato 2, ainda com a habilidade que saiu do jogo. */
const COM_ANTIGA: FichaAntiga = {
    ...HOJE,
    formato: 2,
    escolhas: {
        ...HOJE.escolhas,
        habilidades: [...HOJE.escolhas.habilidades, { id: "velha", habilidade: "ANTIGA" }],
    },
};

const calcular = (ficha: Ficha): unknown =>
    new CalculadorFicha(new LeitorFicha(ficha).montarAgente()).calcular();

describe("AtualizadorFicha", () => {
    it("o formato de hoje é o da última atualização, e o primeiro quando não há nenhuma", () => {
        expect(ATUALIZADOR.formato).toBe(3);
        expect(new AtualizadorFicha([]).formato).toBe(1);
    });

    it("leva o formato 1 e o 2 até o de hoje", () => {
        expect(ATUALIZADOR.atualizar(criarPrimeira()).ficha).toEqual(HOJE);
        expect(ATUALIZADOR.atualizar({ ...HOJE, formato: 2 }).ficha).toEqual(HOJE);
    });

    it("conta o que trocou, e só do que a ficha ainda não tinha", () => {
        expect(ATUALIZADOR.atualizar(criarPrimeira()).trocas)
            .toEqual([{ lugar: "escolhas.itens", texto: "Faca velha agora é Arma mediana." }]);

        expect(ATUALIZADOR.atualizar({ ...HOJE, formato: 2 }).trocas).toEqual([]);
    });

    it("atualizar de novo não muda nada", () => {
        const { ficha } = ATUALIZADOR.atualizar(COM_ANTIGA);

        expect(ATUALIZADOR.atualizar(ficha)).toEqual({ ficha, trocas: [] });
    });

    it("a ficha recebida não muda", () => {
        const recebida = criarPrimeira();
        const antes = JSON.stringify(recebida);

        ATUALIZADOR.atualizar(recebida);

        expect(JSON.stringify(recebida)).toBe(antes);
    });

    it("junta o que perdeu ao que a ficha já tinha para resolver", () => {
        const antiga = { id: "formato-2-1", lugar: "escolhas.itens", nome: "Item", motivo: "saiu." };

        const { ficha } = ATUALIZADOR.atualizar({ ...COM_ANTIGA, paraResolver: [antiga] });

        expect(ficha["paraResolver"]).toEqual([
            antiga,
            {
                id: "formato-3-1",
                lugar: "escolhas.habilidades",
                nome: "Habilidade Antiga",
                motivo: "saiu do jogo. Escolha outra do mesmo Nível.",
            },
        ]);
    });

    it.each(["2", 0, 1.5, null])("com o número estragado (%j), não aplica nada", (formato) => {
        const ficha = { ...criarPrimeira(), formato };

        expect(ATUALIZADOR.atualizar(ficha)).toEqual({ ficha, trocas: [] });
    });
});

describe("o passo Atualizar no preparador", () => {
    it("o código renomeado mantém os mesmos números", () => {
        const { ficha, trocas } = preparar(criarPrimeira());

        expect(ficha).toEqual(HOJE);
        expect(trocas).toHaveLength(1);
        expect(calcular(ficha!)).toEqual(calcular(HOJE));
    });

    it("a escolha sem substituto sai das contas e vira aviso", () => {
        const { ficha, problemas } = preparar(COM_ANTIGA);

        expect(ficha?.escolhas.habilidades).toEqual(HOJE.escolhas.habilidades);
        expect(calcular(ficha!)).toEqual(calcular(HOJE));

        expect(problemas).toContainEqual({
            lugar: "escolhas.habilidades",
            texto: "Habilidade Antiga: saiu do jogo. Escolha outra do mesmo Nível.",
            tipo: "regra",
        });
    });

    it("dispensado o que faltava resolver, o aviso some", () => {
        const { ficha } = preparar(COM_ANTIGA);
        const { problemas } = preparar({ ...ficha, paraResolver: [] });

        expect(problemas.filter(({ texto }) => texto.startsWith("Habilidade Antiga"))).toEqual([]);
    });

    it("a ficha de um formato mais novo é recusada", () => {
        expect(preparar({ ...HOJE, formato: 4 })).toEqual({
            ficha: null,
            problemas: [{
                lugar: "formato",
                texto: "a ficha foi salva por uma versão mais nova do site",
                tipo: "estrutura",
            }],
            trocas: [],
        });
    });

    it("a ficha que não diz o formato não ganha o de hoje", () => {
        expect(completarFicha({ nome: "Ana" }).formato).toBe(1);
        expect(preparar({ ...HOJE, formato: "3" }).ficha).toBeNull();
    });
});

describe("as listas de verdade", () => {
    const LISTAS = {
        agente: ATUALIZACOES_AGENTE,
        criatura: ATUALIZACOES_CRIATURA,
        npc: ATUALIZACOES_NPC,
        bando: ATUALIZACOES_BANDO,
    };

    const ESTRAGADAS: readonly FichaAntiga[] = [
        {},
        { escolhas: null, estado: 3, membro: "x", ataques: {}, paraResolver: 1 },
        { escolhas: { itens: "x", habilidades: [null, 3, {}] }, ataques: [null, 3, {}] },
    ];

    it.each(Object.entries(LISTAS))("%s: em ordem, e nenhuma quebra com ficha estragada", (_, lista) => {
        const formatos = lista.map(({ formato }) => formato);

        // Do 2 em diante, sem pular nem repetir.
        expect(formatos).toEqual(formatos.map((__, indice) => indice + 2));

        for (const ficha of ESTRAGADAS) {
            for (const atualizacao of lista) {
                expect(() => atualizacao.aplicar(ficha)).not.toThrow();
            }
        }
    });

    it("nenhuma ficha de prova muda ao passar pelo preparador", () => {
        const preparador = new PreparadorFicha(PADRAO_AGENTE);

        for (const prova of FICHAS_DE_PROVA) {
            const guardada = guardarFichaDeProva(prova);

            expect(preparador.preparar(guardada)).toMatchObject({ ficha: guardada, trocas: [] });
        }
    });

    it("a habilidade de prova não existe de verdade", () => {
        expect(Object.values(HabilidadeEnum)).not.toContain("ANTIGA");
    });
});
