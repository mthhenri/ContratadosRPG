import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { guardarFichaDeProva } from "../_livro/ficha-guardada";
import { FICHAS_DE_PROVA } from "../_livro/fichas-de-prova";
import { NOME_CLASSE } from "../classes";
import {
    AmplificadorEnum, ArquetipoEnum, CicatrizEnum, ClasseEnum, HabilidadeEnum, ItemEnum,
    MaestriaEnum, ModuloFragmentoEnum, MoldeDomEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import { CalculadorFicha } from "../ficha";
import type {
    AgenteEscolhasDto as Escolhas, AgenteFichaDto as Ficha, AgenteItemDto as Item,
} from "../gravacao";
import { criarFichaVazia } from "./ficha-vazia";
import { LeitorFicha } from "./leitor-ficha";
import { PADRAO_AGENTE } from "./padroes";
import { PreparadorFicha, type Problema } from "./preparador-ficha";

const VAZIA = criarFichaVazia("Prova");

const FACA: Item = {
    id: "faca", item: ItemEnum.ARMA_MEDIANA, quantidade: 1, modificacoes: {}, emUso: true,
};

/** Um Guerreiro de Nível 0 em que nada falta. */
function criarFicha(mudancas: Partial<Escolhas> = {}): Ficha {
    return {
        ...VAZIA,
        escolhas: {
            ...VAZIA.escolhas,
            atributos: criarAtributos({ LUTA: 3, FORCA: 2, VIGOR: 2, DESTREZA: 2, SENTIDOS: 2 }),
            personalidade: {
                palavra: "Valente", significado: "", estagios: [{ custo: 2, texto: "" }],
            },
            origem: {
                nome: "Bombeiro", area: ["Fogo", "Resgate", "Prédios"],
                cicatriz: { tipo: CicatrizEnum.FOBIA, texto: "" },
            },
            habilidades: [
                { id: "h1", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 0 },
                { id: "h2", habilidade: HabilidadeEnum.SACUDIR, nivel: 0 },
            ],
            itens: [FACA],
            ...mudancas,
        },
    };
}

const preparar = (ficha: unknown) => new PreparadorFicha(PADRAO_AGENTE).preparar(ficha);

/** Os avisos de uma ficha certa em que só isto mudou. */
const avisar = (mudancas: Partial<Escolhas>): readonly Problema[] =>
    preparar(criarFicha(mudancas)).problemas;

/** Os lugares apontados, sem repetir. */
const listarLugares = (ficha: unknown): readonly string[] =>
    [...new Set(preparar(ficha).problemas.map(({ lugar }) => lugar))];

describe("a ficha certa", () => {
    it("passa sem nenhum problema e sai igual", () => {
        const ficha = criarFicha();

        expect(preparar(ficha)).toEqual({ ficha, problemas: [], trocas: [] });
    });

    it.each(FICHAS_DE_PROVA)("$id está no formato, e os pontos dela fecham", (prova) => {
        const { ficha, problemas } = preparar(guardarFichaDeProva(prova));

        expect(ficha).not.toBeNull();
        expect(problemas.filter(({ lugar }) => lugar === "escolhas.atributos")).toEqual([]);
    });
});

describe("estrutura", () => {
    it("devolve todos os problemas, cada um com o lugar dele", () => {
        const ficha = criarFicha();

        const { ficha: pronta, problemas } = preparar({
            ...ficha,
            nome: " ",
            sobra: 1,
            escolhas: {
                ...ficha.escolhas,
                atributos: { ...ficha.escolhas.atributos, VIGOR: "2" },
                itens: [FACA, { ...FACA, quantidade: -1, item: "ESPADA_LASER" }],
            },
            estado: { ...ficha.estado, vidaAtual: 1.5 },
        });

        expect(pronta).toBeNull();
        expect(problemas).toEqual([
            { lugar: "sobra", texto: "este campo não existe", tipo: "estrutura" },
            { lugar: "nome", texto: "não pode ficar vazio", tipo: "estrutura" },
            {
                lugar: "escolhas.atributos.VIGOR",
                texto: "esperava um número inteiro de -20 a 99",
                tipo: "estrutura",
            },
            {
                lugar: "escolhas.itens[1].item",
                texto: "\"ESPADA_LASER\" não existe no Contratados 5",
                tipo: "estrutura",
            },
            {
                lugar: "escolhas.itens[1].quantidade",
                texto: "esperava um número inteiro de 0 a 99999",
                tipo: "estrutura",
            },
            {
                lugar: "estado.vidaAtual",
                texto: "esperava um número inteiro de 0 a 99999",
                tipo: "estrutura",
            },
        ]);
    });

    it.each([null, undefined, 3, "ficha", []])("recusa o que nem é uma ficha: %j", (valor) => {
        expect(preparar(valor)).toEqual({
            ficha: null,
            problemas: [{
                lugar: "ficha", texto: "esperava um conjunto de campos", tipo: "estrutura",
            }],
            trocas: [],
        });
    });

    it("a classe sem arquétipo é recusada, porque a ficha não tem conta sem ele", () => {
        const { COMBATENTE, ESPECIALISTA, SUPORTE } = ClasseEnum;

        for (const classe of Object.values(ClasseEnum)) {
            const { ficha, problemas } = preparar(
                criarFicha({ formacao: { classe, arquetipo: null } }),
            );

            const calcular = (pronta: Ficha): unknown =>
                new CalculadorFicha(new LeitorFicha(pronta).montarAgente()).calcular();

            if ([COMBATENTE, ESPECIALISTA, SUPORTE].includes(classe)) {
                expect(ficha).toBeNull();
                expect(problemas).toEqual([{
                    lugar: "escolhas.formacao",
                    texto: `a classe ${NOME_CLASSE[classe]} precisa de um arquétipo`,
                    tipo: "estrutura",
                }]);
            } else {
                // Os três Experimentos passam, e têm conta.
                expect(ficha).not.toBeNull();
                expect(() => calcular(ficha!)).not.toThrow();
            }
        }
    });

    it("com problema de estrutura, as regras nem são lidas", () => {
        const { problemas } = preparar({ ...criarFicha({ personalidade: null }), cor: "azul" });

        expect(problemas.map(({ tipo }) => tipo)).toEqual(["estrutura"]);
    });
});

describe("o que ele completa", () => {
    it("o campo que faltou entra vazio", () => {
        const { ajustes, cor, estado, textos, ...resto } = criarFicha();
        const { legados, ...semLegados } = estado;

        expect(preparar({ ...resto, estado: semLegados }).ficha)
            .toEqual({ ...resto, ajustes, cor, estado: { ...semLegados, legados }, textos });
    });

    it("um valor errado fica como veio e é apontado", () => {
        const ficha = criarFicha();

        expect(listarLugares({ ...ficha, estado: [] })).toEqual(["estado"]);
        expect(listarLugares({ ...ficha, ajustes: 3 })).toEqual(["ajustes"]);
    });

    it("nada é inventado dentro de um campo: um atributo que falta é apontado", () => {
        const ficha = criarFicha();
        const { VIGOR: tirado, ...atributos } = ficha.escolhas.atributos;

        expect(tirado).toBe(2);
        expect(listarLugares({ ...ficha, escolhas: { ...ficha.escolhas, atributos } }))
            .toEqual(["escolhas.atributos.VIGOR"]);
    });

    it("a ficha recebida não muda", () => {
        const recebida = { nome: "Ana" };

        preparar(recebida);

        expect(recebida).toEqual({ nome: "Ana" });
    });
});

describe("regras: só avisam", () => {
    it("a ficha sai pronta mesmo com aviso", () => {
        const { ficha, problemas } = preparar(criarFicha({ personalidade: null }));

        expect(ficha).not.toBeNull();
        expect(problemas).toEqual([{
            lugar: "escolhas.personalidade", texto: "Falta a Personalidade.", tipo: "regra",
        }]);
    });

    it("a formação errada não impede o resto da conferência", () => {
        const formacao = { classe: ClasseEnum.SUPORTE, arquetipo: ArquetipoEnum.GUERREIRO };
        const lugares = listarLugares(criarFicha({ formacao, origem: null }));

        expect(lugares).toContain("escolhas.formacao");
        expect(lugares).toContain("escolhas.origem");

        expect(avisar({ formacao })[0].texto).toBe("Guerreiro não é da classe Suporte.");
    });

    it("cada assunto aponta o lugar dele", () => {
        const atributos = { ...criarFicha().escolhas.atributos, VIGOR: 7 };

        expect(listarLugares(criarFicha({ atributos }))).toEqual(["escolhas.atributos"]);

        expect(avisar({ maestria: MaestriaEnum.APARAR }).map(({ lugar }) => lugar))
            .toEqual(["escolhas.atributos", "escolhas.maestria"]);

        expect(listarLugares(criarFicha({ habilidades: [] }))).toEqual(["escolhas.habilidades"]);
    });

    it("o Experimento sem Peculiaridade é avisado", () => {
        const formacao = { classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null };
        const textos = avisar({ formacao }).map(({ texto }) => texto);

        expect(textos).toContain("Falta a Peculiaridade.");
    });

    it("a modificação que não cabe aponta o item, e a do mercado irregular não olha a patente", () => {
        const cheia: Item = { ...FACA, modificacoes: { LETAL: 1, REFORCADA: 1, SANGRAMENTO: 1 } };

        const listarItens = (item: Item): readonly string[] =>
            avisar({ itens: [FACA, item] }).map(({ lugar, texto }) => `${lugar}: ${texto}`)
                .filter((aviso) => aviso.includes("vagas"));

        expect(listarItens(cheia)).toHaveLength(1);
        expect(listarItens(cheia)[0]).toMatch(/^escolhas\.itens\[1\]: .* usa 3 vagas de 2\.$/);
        expect(listarItens({ ...cheia, irregular: true })).toEqual([]);
    });

    it("o que está em uso ao mesmo tempo é da lista de itens", () => {
        const colete = { ...FACA, id: "c1", item: ItemEnum.COLETE_DE_KEVLAR };

        expect(avisar({ itens: [colete, { ...colete, id: "c2" }] })).toContainEqual({
            lugar: "escolhas.itens",
            texto: "Só uma proteção de Corpo conta por vez.",
            tipo: "regra",
        });
    });

    it("confere os Fragmentos, as mutações e os amplificadores", () => {
        const semTipo = {
            id: "f", modulo: ModuloFragmentoEnum.VII, uso: UsoFragmentoEnum.SOLTO,
            doms: [{ molde: MoldeDomEnum.DANO, tipo: null }] as const,
        };
        const instalado = { id: "a1", amplificador: AmplificadorEnum.DEFESA };

        const problemas = avisar({
            fragmentos: [semTipo],
            mutacoes: [{
                id: "m", tipo: "CORPO", ganho: TipoDanoEnum.QUIMICO, perda: TipoDanoEnum.FISICO,
            }],
            amplificadores: [instalado, { ...instalado, id: "a2" }],
        });

        const lugares = new Set(problemas.map(({ lugar }) => lugar));

        expect(lugares).toEqual(new Set([
            "escolhas.mutacoes", "escolhas.fragmentos", "escolhas.amplificadores",
        ]));
    });
});
