import { describe, expect, it } from "vitest";

import { ATRIBUTOS } from "../atributos";
import {
    ArquetipoEnum, AtributoEnum, ClasseEnum, CondicaoEnum, GrauLesaoEnum, HabilidadeEnum,
    ItemEnum, NumeroAgenteEnum, TipoDanoEnum,
} from "../enums";
import { calcularAgente } from "../ficha";
import { montarIdAjuste } from "../preparador";
import { guardarFichaDeProva } from "../_livro/ficha-guardada";
import { FICHAS_DE_PROVA } from "../_livro/fichas-de-prova";
import { montarResultados } from "../_livro/resultados";
import { compararFichas, listarPartesPerdidas } from "./comparar";
import { conferirFicha, ENDERECOS } from "./formato";
import type {
    AgenteFichaDto, AgenteItemDto, FichaAgenteRevisaoDto, MudancaDto,
} from "./gravacao.dtos";
import {
    criarFichaVazia, lerFicha, listarEscolhasNivel, montarAgente, separarDados,
} from "./montar";
import {
    aplicarMudanca, aplicarMudancas, assinarFichaAgente, assinarMudancas, MudancaInvalidaErro,
} from "./mudancas";
import { ocultarPrivado, ocultarPrivadoDaRevisao } from "./privado";

const ITENS = "escolhas.itens";
const GUARDADAS = FICHAS_DE_PROVA.map(guardarFichaDeProva);
/** Uma ficha cheia: itens, fragmentos, lesões e habilidades. */
const CHEIA = GUARDADAS.reduce((maior, ficha) =>
    (JSON.stringify(ficha).length > JSON.stringify(maior).length ? ficha : maior));

function criarItem(id: string, parcial: Partial<AgenteItemDto> = {}): AgenteItemDto {
    return {
        id, item: ItemEnum.BANDAGEM, quantidade: 1, modificacoes: {}, emUso: true, ...parcial,
    };
}

function criarAjuste(numero: NumeroAgenteEnum, diferenca: number, atributo?: AtributoEnum): MudancaDto {
    const alvo = { numero, ...(atributo && { atributo }) };
    return {
        tipo: "POR", parte: "ajustes",
        elemento: { id: montarIdAjuste(alvo), ...alvo, diferenca } as never,
    };
}

function criarRevisao(
    revisao: number, revisaoBase: number, ...mudancas: readonly MudancaDto[]
): FichaAgenteRevisaoDto {
    return {
        revisao, revisaoBase, mudancas, codigo: `c${revisao}`, autorId: 1, autorNome: "Autor",
        data: "2026-12-28T00:00:00.000Z",
    };
}

function criarSorteio(semente: number): (limite: number) => number {
    let estado = semente;
    return (limite) => {
        estado = (estado * 1103515245 + 12345) % 2147483648;
        return Math.floor(estado / 2147483648 * limite);
    };
}

describe("formato da ficha guardada", () => {
    it.each(FICHAS_DE_PROVA.map((ficha, indice) => ({ ficha, guardada: GUARDADAS[indice] })))(
        "$ficha.id passa pelo JSON e dá os mesmos números", ({ ficha, guardada }) => {
            expect(conferirFicha(guardada)).toBeNull();
            const dados = JSON.parse(JSON.stringify(separarDados(guardada))) as never;
            const agente = montarAgente(lerFicha(guardada.nome, null, dados));
            const doFragmento = new Map(ficha.agente.fragmentos?.flatMap(({ doms }, posicao) =>
                doms.map((dom, indice) =>
                    [agente.fragmentos![posicao].doms[indice], ficha.rotulos.get(dom)!] as const)));
            const resultados = montarResultados({ ...ficha, agente, rotulos: doFragmento });
            expect(Object.fromEntries(resultados)).toEqual(Object.fromEntries(
                ficha.esperado.map(({ grupo, numero, resultado }) =>
                    [`${grupo} | ${numero}`, resultado]),
            ));
        });

    it("uma ficha vazia vale, e a que não tem uma parte nova recebe a parte vazia", () => {
        const vazia = criarFichaVazia("Recruta");
        expect(conferirFicha(vazia)).toBeNull();
        const estado = Object.fromEntries(
            Object.entries(vazia.estado).filter(([parte]) => parte !== "gastoTurno"),
        );
        const lida = lerFicha("Recruta", "#aabbcc", {
            escolhas: vazia.escolhas, estado: estado as never,
        });
        expect(lida).toEqual({ ...vazia, cor: "#aabbcc" });
    });

    it("não inventa a cor que faltou: o rascunho estragado continua recusado", () => {
        const lida = lerFicha("Agente", undefined as unknown as null, {});

        expect(conferirFicha(lida)).toMatch(/^ficha\.cor: /);
    });

    it("abre uma ficha gravada antes dos pontos herdados", () => {
        const vazia = criarFichaVazia("Recruta");
        const escolhas = Object.fromEntries(
            Object.entries(vazia.escolhas).filter(([parte]) => parte !== "pontosHerdados"),
        );
        expect(lerFicha("Recruta", null, { ...vazia, escolhas: escolhas as never }).escolhas)
            .toEqual(vazia.escolhas);
    });

    it.each<[string, (ficha: AgenteFichaDto) => unknown, RegExp]>([
        ["campo a mais", (ficha) => ({ ...ficha, vidaMaxima: 10 }), /ficha\.vidaMaxima: este campo/],
        ["parte que falta", (ficha) => ({ ...ficha, textos: undefined }), /ficha\.textos: esperava/],
        ["nome vazio", (ficha) => ({ ...ficha, nome: "  " }), /nome: não pode ficar vazio/],
        ["Nível 21", (ficha) => ({ ...ficha, escolhas: { ...ficha.escolhas, nivel: 21 } }),
            /nivel: esperava um número inteiro de 0 a 20/],
        ["total guardado", (ficha) => ({ ...ficha, estado: { ...ficha.estado, vidaMaxima: 90 } }),
            /estado\.vidaMaxima: este campo não existe/],
        ["item da 4.1.4", (ficha) => ({
            ...ficha,
            escolhas: { ...ficha.escolhas, itens: [{ ...criarItem("a"), item: "PISTOLA_VELHA" }] },
        }), /itens\[0\]\.item: "PISTOLA_VELHA" não existe/],
        ["item do livro e inventado", (ficha) => ({
            ...ficha,
            escolhas: {
                ...ficha.escolhas, itens: [{
                    ...criarItem("a"),
                    personalizado: { nome: "x", texto: "", peso: 1, custo: 0, bonus: [] },
                }],
            },
        }), /só um deles/],
        ["Machucado marcado à mão", (ficha) => ({
            ...ficha,
            estado: { ...ficha.estado, condicoes: [{ id: "a", condicao: CondicaoEnum.MACHUCADO }] },
        }), /"MACHUCADO" não existe/],
        ["ajuste sem o atributo", (ficha) => ({
            ...ficha,
            ajustes: [{ id: "DT_ATRIBUTO", numero: NumeroAgenteEnum.DT_ATRIBUTO, diferenca: 1 }],
        }), /precisa de um atributo/],
        ["ajuste num número que não aceita", (ficha) => ({
            ...ficha, ajustes: [{
                id: "LIMITE_TRAUMAS", numero: NumeroAgenteEnum.LIMITE_TRAUMAS, diferenca: 1,
            }],
        }), /"LIMITE_TRAUMAS" não existe/],
        ["ajuste com outro código", (ficha) => ({
            ...ficha, ajustes: [{ id: "x", numero: NumeroAgenteEnum.DEFESA, diferenca: 1 }],
        }), /código não é o do número/],
        ["nada", () => null, /esperava um conjunto/],
    ])("recusa %s, dizendo onde", (_, mudar, motivo) => {
        expect(conferirFicha(mudar(criarFichaVazia("Recruta")))).toMatch(motivo);
    });

    it("o que a mesa inventou pesa, dá bônus e aparece com nome na conta", () => {
        const item = criarItem("talisma", {
            item: undefined, quantidade: 2,
            personalizado: {
                nome: "Talismã", texto: "Frio ao toque.", peso: 1.5, custo: 0,
                bonus: [{ numero: NumeroAgenteEnum.DEFESA, valor: 3 }],
            },
        });
        const base = criarFichaVazia("Recruta");
        const por = (elemento: AgenteItemDto): AgenteFichaDto =>
            aplicarMudanca(base, { tipo: "POR", parte: ITENS, elemento });
        const calcular = (ficha: AgenteFichaDto) => calcularAgente(montarAgente(ficha));
        expect(calcular(por(item)).pesoCarregado).toBe(3);
        expect(calcular(por(item)).defesa.parcelas).toContainEqual({ origem: "Talismã", valor: 3 });
        const guardado = calcular(por({ ...item, emUso: false }));
        expect(guardado.pesoCarregado).toBe(3);
        expect(guardado.defesa.total).toBe(calcular(base).defesa.total);
    });

    it("Corroído soma por tipo do golpe", () => {
        const { BALISTICO, FISICO } = TipoDanoEnum;
        const condicao = CondicaoEnum.CORROIDO;
        const vazia = criarFichaVazia("Recruta");
        const agente = montarAgente({
            ...vazia,
            estado: {
                ...vazia.estado,
                condicoes: [
                    { id: "a", condicao, tipoDano: FISICO, acumulos: 2 },
                    { id: "b", condicao, tipoDano: FISICO },
                    { id: "c", condicao, tipoDano: BALISTICO, acumulos: 1 },
                ],
            },
        });
        expect(agente.corroido).toEqual({ [FISICO]: 3, [BALISTICO]: 1 });
    });
});

describe("mudanças", () => {
    const base = criarFichaVazia("Recruta");
    const vidaCheia = calcularAgente(montarAgente(base)).vidaMaxima.total;
    const comVida = aplicarMudanca(base, { tipo: "DEFINIR", parte: "estado.vidaAtual", valor: 10 });

    it("muda só o caminho da parte", () => {
        const nova = aplicarMudanca(base, {
            tipo: "DEFINIR", parte: "escolhas.atributos.VIGOR", valor: 4,
        });
        expect(nova.escolhas.atributos).toEqual({ ...base.escolhas.atributos, VIGOR: 4 });
        expect(nova.estado).toBe(base.estado);
        expect(nova.escolhas.itens).toBe(base.escolhas.itens);
        expect(base.escolhas.atributos.VIGOR).toBe(1);
    });

    it("dois golpes somam em qualquer ordem, a Vida para em 0 e a cura para na máxima", () => {
        const golpe = (diferenca: number): MudancaDto =>
            ({ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca });
        expect(aplicarMudancas(comVida, [golpe(-3), golpe(-4)]).estado.vidaAtual).toBe(3);
        expect(aplicarMudancas(comVida, [golpe(-4), golpe(-3)]).estado.vidaAtual).toBe(3);
        expect(aplicarMudanca(comVida, golpe(-99)).estado.vidaAtual).toBe(0);
        expect(aplicarMudanca(comVida, golpe(999)).estado.vidaAtual).toBe(vidaCheia);
    });

    it("o golpe parte da Vida em jogo, e não da guardada antes de a máxima cair", () => {
        const cheia = aplicarMudanca(base, { tipo: "DEFINIR", parte: "estado.vidaAtual", valor: vidaCheia });
        const ferida = aplicarMudancas(cheia, [
            criarAjuste(NumeroAgenteEnum.VIDA_MAXIMA, -5),
            { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -2 },
        ]);
        expect(ferida.estado.vidaAtual).toBe(vidaCheia - 7);
    });

    it("a Energia passa de 0 para baixo", () => {
        const nova = aplicarMudanca(base, {
            tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -9,
        });
        expect(nova.estado.energiaAtual).toBe(-9);
    });

    it("mexe em um elemento sem tocar nos outros", () => {
        const com = aplicarMudancas(base, ["a", "b", "c"].map((id): MudancaDto =>
            ({ tipo: "POR", parte: ITENS, elemento: criarItem(id, { quantidade: 5 }) })));
        const nova = aplicarMudancas(com, [
            { tipo: "SOMAR", parte: ITENS, id: "a", campo: "quantidade", diferenca: -2 },
            { tipo: "ALTERAR", parte: ITENS, id: "b", campos: { emUso: false, quebrado: true } },
            { tipo: "ORDENAR", parte: ITENS, ids: ["c", "a"] },
        ]);
        expect(nova.escolhas.itens.map(({ id }) => id)).toEqual(["c", "a", "b"]);
        expect(nova.escolhas.itens[1].quantidade).toBe(3);
        expect(nova.escolhas.itens[2]).toMatchObject({ emUso: false, quebrado: true });
        expect(nova.escolhas.itens[0]).toBe(com.escolhas.itens[2]);
        const inteiro = aplicarMudanca(nova, {
            tipo: "ALTERAR", parte: ITENS, id: "b", campos: { quebrado: null },
        });
        expect(inteiro.escolhas.itens[2]).not.toHaveProperty("quebrado");
    });

    it("mudança em elemento que já saiu não vale", () => {
        const mudancas: readonly MudancaDto[] = [
            { tipo: "ALTERAR", parte: ITENS, id: "x", campos: { emUso: false } },
            { tipo: "SOMAR", parte: ITENS, id: "x", campo: "quantidade", diferenca: 1 },
            { tipo: "TIRAR", parte: ITENS, id: "x" },
        ];
        for (const mudanca of mudancas) expect(aplicarMudanca(base, mudanca)).toBe(base);
    });

    it.each<[string, unknown]>([
        ["parte que não existe", { tipo: "DEFINIR", parte: "estado.vidaMaxima", valor: 1 }],
        ["parte herdada", { tipo: "DEFINIR", parte: "constructor", valor: 1 }],
        ["__proto__", { tipo: "DEFINIR", parte: "estado.__proto__", valor: {} }],
        ["grupo inteiro", { tipo: "DEFINIR", parte: "estado", valor: base.estado }],
        ["lista inteira", { tipo: "DEFINIR", parte: ITENS, valor: [] }],
        ["os dez atributos juntos", {
            tipo: "DEFINIR", parte: "escolhas.atributos", valor: base.escolhas.atributos,
        }],
        ["soma quebrada", { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: 1.5 }],
        ["soma em texto", { tipo: "SOMAR", parte: "textos.historia", diferenca: 1 }],
        ["soma em lista sem dizer onde", { tipo: "SOMAR", parte: ITENS, diferenca: 1 }],
        ["código trocado", { tipo: "ALTERAR", parte: ITENS, id: "a", campos: { id: "b" } }],
        ["elemento sem código", { tipo: "POR", parte: ITENS, elemento: { item: "BANDAGEM" } }],
        ["elemento em parte única", { tipo: "TIRAR", parte: "nome", id: "a" }],
        ["ordem sem lista", { tipo: "ORDENAR", parte: ITENS }],
        ["operação que não existe", { tipo: "APAGAR", parte: ITENS }],
        ["nada", null],
    ])("recusa %s", (_, mudanca) => {
        const com = aplicarMudanca(base, { tipo: "POR", parte: ITENS, elemento: criarItem("a") });
        expect(() => aplicarMudanca(com, mudanca as MudancaDto)).toThrow(MudancaInvalidaErro);
    });

    it("mudar classe, Nível, item ou condição não apaga ajuste", () => {
        const { DEFESA, ATRIBUTO } = NumeroAgenteEnum;
        const ajustada = aplicarMudancas(CHEIA, [
            criarAjuste(DEFESA, -2), criarAjuste(ATRIBUTO, 1, AtributoEnum.LUTA),
        ]);
        const mudada = aplicarMudancas(ajustada, [
            { tipo: "DEFINIR", parte: "escolhas.nivel", valor: 3 },
            {
                tipo: "DEFINIR", parte: "escolhas.formacao",
                valor: { classe: ClasseEnum.SUPORTE, arquetipo: ArquetipoEnum.DIPLOMATA },
            },
            { tipo: "TIRAR", parte: ITENS, id: CHEIA.escolhas.itens[0].id },
            {
                tipo: "POR", parte: "estado.condicoes",
                elemento: { id: "a", condicao: CondicaoEnum.EXPOSTO } as never,
            },
        ]);
        expect(mudada.ajustes).toBe(ajustada.ajustes);
        expect(calcularAgente(montarAgente(mudada)).defesa.parcelas.at(-1))
            .toEqual({ origem: "Ajuste", valor: -2 });
    });

    it("assina os ajustes de uma ficha nova, por cima do que veio", () => {
        const ajuste = { id: "DEFESA", numero: NumeroAgenteEnum.DEFESA, diferenca: 1, autorId: 99 };
        const ficha = assinarFichaAgente({
            ficha: { ...base, ajustes: [ajuste] }, autorId: 2, autorNome: "Pessoa", data: "hoje",
        });
        expect(ficha.ajustes).toEqual([{ ...ajuste, autorId: 2, autorNome: "Pessoa", data: "hoje" }]);
        expect(ficha.nome).toBe(base.nome);
    });

    it("há um ajuste por número, com o autor e a data de quem grava", () => {
        const assinar = (mudanca: MudancaDto, autorId: number): MudancaDto => assinarMudancas({
            mudancas: [mudanca], autorId, autorNome: `Pessoa ${autorId}`, data: `dia ${autorId}`,
        })[0];
        const forjada = criarAjuste(NumeroAgenteEnum.DEFESA, 1);
        const nova = aplicarMudancas(base, [
            assinar({ ...forjada, elemento: { ...(forjada as { elemento: object }).elemento, autorId: 99 } } as never, 1),
            assinar(criarAjuste(NumeroAgenteEnum.DEFESA, 4), 2),
        ]);
        expect(nova.ajustes).toEqual([{
            id: "DEFESA", numero: "DEFESA", diferenca: 4, autorId: 2, autorNome: "Pessoa 2",
            data: "dia 2",
        }]);
        const alterada = aplicarMudanca(nova, assinar({
            tipo: "ALTERAR", parte: "ajustes", id: "DEFESA", campos: { diferenca: 5 },
        }, 3));
        expect(alterada.ajustes[0]).toMatchObject({ diferenca: 5, autorId: 3 });
    });
});

/** Mudança sorteada, de qualquer tipo, sobre a ficha de agora. */
function sortearMudanca(ficha: AgenteFichaDto, sortear: (limite: number) => number): MudancaDto {
    const { itens } = ficha.escolhas;
    const id = itens[sortear(itens.length)]?.id ?? "nenhum";
    const atributo = ATRIBUTOS[sortear(ATRIBUTOS.length)];
    const opcoes: readonly (() => MudancaDto)[] = [
        () => ({ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: sortear(40) - 25 }),
        () => ({ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: sortear(20) - 12 }),
        () => ({ tipo: "DEFINIR", parte: `escolhas.atributos.${atributo}`, valor: sortear(8) }),
        () => ({ tipo: "DEFINIR", parte: "escolhas.nivel", valor: sortear(21) }),
        () => ({ tipo: "DEFINIR", parte: "nome", valor: `Nome ${sortear(1000)}` }),
        () => ({ tipo: "DEFINIR", parte: "textos.historia", valor: `Texto ${sortear(1000)}` }),
        () => ({
            tipo: "POR", parte: ITENS,
            elemento: criarItem(`novo-${sortear(9)}`, { quantidade: sortear(9) }),
        }),
        () => ({ tipo: "TIRAR", parte: ITENS, id }),
        () => ({
            tipo: "ALTERAR", parte: ITENS, id,
            campos: sortear(2) ? { emUso: sortear(2) === 1, quebrado: true } : { quebrado: null },
        }),
        () => ({ tipo: "SOMAR", parte: ITENS, id, campo: "quantidade", diferenca: sortear(7) - 3 }),
        () => ({
            tipo: "ORDENAR", parte: ITENS,
            ids: [...itens].map((item) => item.id).sort(() => sortear(3) - 1),
        }),
        () => criarAjuste(NumeroAgenteEnum.VIDA_MAXIMA, sortear(41) - 20),
        () => ({
            tipo: "POR", parte: "estado.lesoes",
            elemento: { id: `l${sortear(3)}`, atributo, grau: GrauLesaoEnum.MORTAL } as never,
        }),
        () => ({ tipo: "TIRAR", parte: "ajustes", id: "VIDA_MAXIMA" }),
        () => ({
            tipo: "POR", parte: "escolhas.habilidades",
            elemento: { id: `h${sortear(4)}`, habilidade: HabilidadeEnum.PAIOL } as never,
        }),
    ];
    return opcoes[sortear(opcoes.length)]();
}

describe("voltar a um ponto anterior", () => {
    it.each(Array.from({ length: 40 }, (_, semente) => semente + 1))(
        "sequência sorteada %i: volta passo a passo e de uma vez", (semente) => {
            const sortear = criarSorteio(semente);
            const pontos = [GUARDADAS[semente % GUARDADAS.length]];
            const desfazer: (readonly MudancaDto[])[] = [];
            for (let passo = 0; passo < 30; passo++) {
                const antes = pontos.at(-1)!;
                const depois = aplicarMudancas(antes, Array.from(
                    { length: 1 + sortear(3) }, () => sortearMudanca(antes, sortear),
                ));
                desfazer.push(compararFichas(depois, antes));
                pontos.push(depois);
                expect(conferirFicha(depois)).toBeNull();
            }
            let ficha = pontos.at(-1)!;
            for (let passo = desfazer.length - 1; passo >= 0; passo--) {
                ficha = aplicarMudancas(ficha, desfazer[passo]);
                expect(ficha).toEqual(pontos[passo]);
            }
            const alvo = pontos[sortear(pontos.length)];
            const volta = compararFichas(pontos.at(-1)!, alvo);
            expect(aplicarMudancas(pontos.at(-1)!, volta)).toEqual(alvo);
        });

    it("fichas iguais não têm diferença", () => {
        expect(compararFichas(CHEIA, structuredClone(CHEIA))).toEqual([]);
    });
});

describe("partes perdidas", () => {
    const nome = (valor: string): MudancaDto => ({ tipo: "DEFINIR", parte: "nome", valor });
    const golpe: MudancaDto = { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -1 };
    const uso = (id: string, campos: object): MudancaDto =>
        ({ tipo: "ALTERAR", parte: ITENS, id, campos: campos as never });

    it("avisa quem mandou antes, quando o outro não tinha visto", () => {
        expect(listarPartesPerdidas(criarRevisao(5, 4, nome("A")), criarRevisao(6, 4, nome("B"))))
            .toEqual(["nome"]);
        expect(listarPartesPerdidas(criarRevisao(5, 4, nome("A")), criarRevisao(6, 5, nome("B"))))
            .toEqual([]);
        expect(listarPartesPerdidas(criarRevisao(6, 4, nome("B")), criarRevisao(5, 4, nome("A"))))
            .toEqual([]);
    });

    it.each<[string, MudancaDto, MudancaDto, number]>([
        ["duas somas", golpe, golpe, 0],
        ["soma e valor fixo", golpe, { tipo: "DEFINIR", parte: "estado.vidaAtual", valor: 9 }, 1],
        ["itens diferentes", uso("a", { emUso: true }), uso("b", { emUso: true }), 0],
        ["campos diferentes do mesmo item", uso("a", { emUso: true }), uso("a", { quebrado: true }), 0],
        ["mesmo campo do mesmo item", uso("a", { emUso: true }), uso("a", { emUso: false }), 1],
        ["item mexido e tirado", uso("a", { emUso: true }), { tipo: "TIRAR", parte: ITENS, id: "a" }, 1],
        ["item mexido e outro tirado", uso("a", { emUso: true }), { tipo: "TIRAR", parte: ITENS, id: "ab" }, 0],
    ])("%s", (_, minha, outra, perdidas) => {
        expect(listarPartesPerdidas(criarRevisao(5, 4, minha), criarRevisao(6, 4, outra)))
            .toHaveLength(perdidas);
    });
});

describe("o que só o dono e o mestre veem", () => {
    it("sai da ficha e da revisão, e a revisão continua na conta", () => {
        const ficha = aplicarMudancas(criarFichaVazia("Recruta"), [
            { tipo: "DEFINIR", parte: "textos.historia", valor: "segredo" },
            { tipo: "DEFINIR", parte: "textos.anotacoes", valor: "segredo" },
            { tipo: "DEFINIR", parte: "textos.aparencia", valor: "alto" },
        ]);
        expect(ocultarPrivado(ficha).textos).toEqual({ aparencia: "alto", historia: "", anotacoes: "" });
        const revisao = ocultarPrivadoDaRevisao(criarRevisao(
            2, 1, { tipo: "DEFINIR", parte: "textos.historia", valor: "segredo" },
        ));
        expect(revisao).toMatchObject({ revisao: 2, mudancas: [] });
    });
});

it("toda parte da ficha tem um endereço só, menos o formato, que ninguém muda na mão", () => {
    const { formato, escolhas, estado, textos, ...avulsas } = criarFichaVazia("Recruta");

    expect(formato).toBe(1);
    const { atributos, ...outras } = escolhas;
    const enderecar = (grupo: string, partes: object): readonly string[] =>
        Object.keys(partes).map((parte) => `${grupo}.${parte}`);
    expect([...ENDERECOS].sort()).toEqual([
        ...Object.keys(avulsas), ...enderecar("escolhas", outras),
        ...enderecar("escolhas.atributos", atributos), ...enderecar("estado", estado),
        ...enderecar("textos", textos),
    ].sort());
});

describe("habilidades por Nível", () => {
    it("separa o que veio de um Nível, do livro ou da mesa", () => {
        const personalizado = { nome: "Faro", texto: "", custo: 1, momento: null, bonus: [] };
        expect(listarEscolhasNivel([
            { id: "a", habilidade: HabilidadeEnum.RUPTURA, nivel: 0 },
            { id: "b", personalizado, nivel: 1 },
            { id: "c", habilidade: HabilidadeEnum.EVASAO },
        ])).toEqual([
            { nivel: 0, habilidades: [HabilidadeEnum.RUPTURA], personalizadas: 0 },
            { nivel: 1, habilidades: [], personalizadas: 1 },
        ]);
    });

    it("aceita só as condições do Organismo Teimoso", () => {
        const vazia = criarFichaVazia("Agente");
        const parte = "escolhas.condicaoMaestria";
        expect(aplicarMudanca(vazia, { tipo: "DEFINIR", parte, valor: CondicaoEnum.SANGRAMENTO })
            .escolhas.condicaoMaestria).toBe(CondicaoEnum.SANGRAMENTO);
        expect(() => aplicarMudanca(vazia, { tipo: "DEFINIR", parte, valor: CondicaoEnum.CAIDO }))
            .toThrow(MudancaInvalidaErro);
    });
});
