import { describe, expect, it } from "vitest";

import {
    ArquetipoEnum, AtributoEnum, CicatrizEnum, ClasseEnum, ComecoAgenteEnum, HabilidadeEnum,
    ItemEnum, MaestriaEnum, PassoCriacaoEnum, PatenteEnum, SituacaoNovoAgenteEnum,
} from "../enums";
import { conferirFicha, criarFichaVazia, type AgenteFichaDto } from "../gravacao";
import { aplicarCriacao, calcularCriacao, concluirCriacao, criarCriacaoVazia } from "./criacao";
import type { AgenteCriacaoDto } from "./criacao.dtos";
import { listarFaltasFicha, listarPendencias } from "./pendencias";

const { DESTREZA, FORCA, INTELECTO, LUTA, SENTIDOS, SOCIAL, VIGOR } = AtributoEnum;
const { APOSENTADORIA, CONTENCAO, MORTE_OU_INICIO } = SituacaoNovoAgenteEnum;
const VAZIA = criarCriacaoVazia();
const montar = (campos: Partial<AgenteCriacaoDto>): AgenteCriacaoDto => ({ ...VAZIA, ...campos });
const pontos = (campos: Partial<Record<AtributoEnum, number>>) =>
    ({ ...VAZIA.pontosLivres, ...campos });

/** Uma ficha com a criação aplicada sobre a vazia. */
function preencher(criacao: AgenteCriacaoDto, nome = "Agente"): AgenteFichaDto {
    return aplicarCriacao({ ficha: criarFichaVazia(nome), antes: VAZIA, depois: criacao });
}

function listar(ficha: AgenteFichaDto, criacao: AgenteCriacaoDto, passo: PassoCriacaoEnum) {
    return listarPendencias({ ficha, criacao }).filter((item) => item.passo === passo)
        .map(({ texto }) => texto);
}

describe("começo — livro, Iniciando um Novo Agente", () => {
    it("do zero, entra no Nível 0 sem Prestígio, e o Experimento, com −1", () => {
        expect(calcularCriacao(VAZIA)).toMatchObject({
            nivel: 0, prestigio: 0, patente: PatenteEnum.AGENTE, amaldicoado: false,
        });
        const formacao = { classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null };
        expect(calcularCriacao(montar({ formacao }))).toMatchObject({
            prestigio: -1, patente: PatenteEnum.AGENTE,
        });
    });

    it("num esquadrão, sai da média e do motivo da entrada", () => {
        const esquadrao = [4, 4, 5, 7].map((nivel) => ({ nivel, prestigio: 28 }));
        const comeco = ComecoAgenteEnum.ESQUADRAO;
        expect(calcularCriacao(montar({ comeco, esquadrao, situacao: MORTE_OU_INICIO })))
            .toMatchObject({ nivel: 4, prestigio: 24, patente: PatenteEnum.FORCA_TAREFA });
        expect(calcularCriacao(montar({ comeco, esquadrao, situacao: APOSENTADORIA })).prestigio)
            .toBe(26);
        expect(calcularCriacao(montar({ comeco, esquadrao, situacao: CONTENCAO })))
            .toMatchObject({ prestigio: 23, amaldicoado: true });
    });

    it("com o Nível dito pelo Mestre, vale o que ele disser", () => {
        const criacao = montar({
            comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 9, prestigio: 40 },
        });
        expect(calcularCriacao(criacao)).toMatchObject({
            nivel: 9, prestigio: 40, patente: PatenteEnum.FORCA_TAREFA_ESPECIAL,
        });
    });
});

describe("atributos — livro, Atributos e Classes e Arquétipos", () => {
    it("soma o ponto base, o do arquétipo e os livres", () => {
        const { atributosCriacao, pontosLivres } = calcularCriacao(montar({
            pontosLivres: pontos({ LUTA: 1, VIGOR: 1, DESTREZA: 1, SENTIDOS: 1, SOCIAL: 0 }),
        }));
        expect(atributosCriacao).toMatchObject({
            [LUTA]: 3, [FORCA]: 2, [VIGOR]: 2, [DESTREZA]: 2, [SENTIDOS]: 2, [INTELECTO]: 1,
        });
        expect(pontosLivres).toEqual({ usados: 4, total: 4 });
    });

    it("zerar um atributo devolve o ponto dele", () => {
        const { atributosCriacao, pontosLivres } = calcularCriacao(montar({
            pontosLivres: pontos({ LUTA: 1, VIGOR: 1, DESTREZA: 1, SENTIDOS: 1, FORCA: 0,
                SOCIAL: -1, INTELECTO: 1 }),
        }));
        expect(atributosCriacao[SOCIAL]).toBe(0);
        expect(pontosLivres.usados).toBe(4);
    });

    it("o ponto de escolha só vale entre as opções do arquétipo", () => {
        const formacao = {
            classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ENGENHEIRO,
        };
        expect(calcularCriacao(montar({ formacao })).bonus).toEqual([INTELECTO]);
        expect(calcularCriacao(montar({ formacao, bonus: [null, DESTREZA] })).bonus)
            .toEqual([INTELECTO, DESTREZA]);
        expect(calcularCriacao(montar({ formacao, bonus: [null, SOCIAL] })).bonus)
            .toEqual([INTELECTO]);
    });

    it("o ponto que passaria do limite vai para outro atributo, e só ele", () => {
        const pontosLivres = pontos({ LUTA: 2, VIGOR: 1, DESTREZA: 1, SENTIDOS: 0, SOCIAL: 0 });
        const { AGENTE, ATRIBUTOS } = PassoCriacaoEnum;
        const cheio = montar({ pontosLivres });
        expect(listar(preencher(cheio), cheio, ATRIBUTOS)).not.toEqual([]);
        const mudado = montar({ pontosLivres, bonus: [SENTIDOS, null] });
        expect(calcularCriacao(mudado).bonus).toEqual([SENTIDOS, FORCA]);
        expect(calcularCriacao(mudado).atributosCriacao)
            .toMatchObject({ [LUTA]: 3, [FORCA]: 2, [SENTIDOS]: 2 });
        expect(listar(preencher(mudado), mudado, ATRIBUTOS)).toEqual([]);
        expect(listar(preencher(mudado), mudado, AGENTE)).toEqual([]);
        // Se ainda cabe, ele fica onde o arquétipo manda.
        const cabe = montar({
            pontosLivres: pontos({ LUTA: 1, VIGOR: 1, DESTREZA: 1, SENTIDOS: 1, SOCIAL: 0 }),
            bonus: [SOCIAL, null],
        });
        expect(calcularCriacao(cabe).bonus).toEqual([LUTA, FORCA]);
    });

    it("os pontos do antecessor só entram em quem vem depois de alguém", () => {
        const pontosHerdados = { treinamento: 2, instrutor: 1 };
        expect(calcularCriacao(montar({ pontosHerdados })).pontosLivres.total).toBe(4);
        const depois = montar({ comeco: ComecoAgenteEnum.ESQUADRAO, pontosHerdados });
        expect(calcularCriacao(depois).pontosLivres.total).toBe(7);
        // A ficha guarda de onde vieram.
        expect(aplicarCriacao({ ficha: criarFichaVazia(""), antes: VAZIA, depois })
            .escolhas.pontosHerdados).toEqual(pontosHerdados);
    });

    it("os Níveis dão os seus pontos, e a Maestria custa 2 deles", () => {
        const criacao = montar({
            comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 4, prestigio: 12 },
            pontosNiveis: pontos({ LUTA: 3, VIGOR: 1 }),
        });
        const { atributos, pontosNiveis } = calcularCriacao(criacao, true);
        expect(pontosNiveis).toEqual({ usados: 6, total: 6 });
        expect(atributos[LUTA]).toBe(5);
    });
});

describe("dinheiro — livro, Dinheiro Inicial e Bônus Monetário", () => {
    it("soma os 4D4, o bônus de quem entra acima do Nível 0 e o herdado", () => {
        expect(calcularCriacao(VAZIA).dinheiro.total).toBe(0);
        expect(calcularCriacao(montar({ dadosDinheiro: 10 })).dinheiro.total).toBe(3500);
        const { dinheiro } = calcularCriacao(montar({
            comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 6, prestigio: 24 },
            dadosDinheiro: 10, dinheiroHerdado: 750,
        }));
        expect(dinheiro).toEqual({
            total: 40250,
            parcelas: [
                { origem: "Dinheiro Inicial", valor: 3500 },
                { origem: "Bônus Monetário", valor: 36000 },
                { origem: "Deixado pelo antecessor", valor: 750 },
            ],
        });
    });

    it("mudar a criação não devolve o que já foi gasto", () => {
        const antes = montar({ dadosDinheiro: 10 });
        const ficha = preencher(antes);
        const gastou = { ...ficha, estado: { ...ficha.estado, dinheiro: 500 } };
        const depois = montar({ dadosDinheiro: 4 });
        expect(aplicarCriacao({ ficha: gastou, antes, depois }).estado.dinheiro).toBe(-1000);
    });
});

describe("ficha criada", () => {
    it("leva as escolhas, deixa o resto como estava e enche a Vida e a Energia", () => {
        const criacao = montar({
            comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 3, prestigio: 12 },
            pontosNiveis: pontos({ LUTA: 2 }), dadosDinheiro: 4,
        });
        const ficha = concluirCriacao(preencher(criacao, " Agente "));
        expect(ficha.nome).toBe("Agente");
        expect(ficha.escolhas).toMatchObject({ nivel: 3, formacao: criacao.formacao });
        expect(ficha.escolhas.atributos[LUTA]).toBe(4);
        expect(ficha.estado).toMatchObject({
            prestigio: 12, patente: PatenteEnum.VETERANO, dinheiro: 2000 + 12 * 1250,
        });
        expect(ficha.estado.vidaAtual).toBeGreaterThan(0);
        expect(ficha.estado.energiaAtual).toBeGreaterThan(0);
        expect(conferirFicha(ficha)).toBeNull();
    });
});

describe("pendências", () => {
    const { AGENTE, ATRIBUTOS, COMECO, EQUIPAMENTO, HABILIDADES, ORIGEM } = PassoCriacaoEnum;

    it("diz tudo que falta numa criação vazia", () => {
        const pendencias = listarPendencias({ ficha: criarFichaVazia(""), criacao: VAZIA });
        expect(pendencias.map(({ texto }) => texto)).toEqual([
            "Falta o nome.",
            "Falta distribuir 4 pontos da criação.",
            "Falta escolher habilidade no Nível 0.",
            "Falta a Personalidade.",
            "Falta a Origem.",
            "Falta rolar o Dinheiro Inicial.",
            "Falta escolher o equipamento inicial.",
        ]);
    });

    it("não tem nada a dizer de um agente completo de Nível 0", () => {
        const criacao = montar({
            dadosDinheiro: 10,
            pontosLivres: pontos({ LUTA: 1, VIGOR: 1, DESTREZA: 1, SENTIDOS: 1 }),
        });
        const base = preencher(criacao);
        const ficha: AgenteFichaDto = {
            ...base,
            escolhas: {
                ...base.escolhas,
                habilidades: [
                    HabilidadeEnum.ESFORCO_EXTRA, HabilidadeEnum.ATAQUE_DUPLO,
                    HabilidadeEnum.DESENGAJAR, HabilidadeEnum.CARREGAR_FERIDO,
                ].map((habilidade) => ({ id: habilidade, habilidade, nivel: 0 })),
                personalidade: {
                    palavra: "Teimoso", significado: "", estagios: [{ custo: 2, texto: "Refaz." }],
                },
                origem: {
                    nome: "Bombeiro", area: ["Fogo", "Resgate", "Prédios"],
                    cicatriz: { tipo: CicatrizEnum.HABITO, texto: "Fuma" },
                },
                itens: [{
                    id: "um", item: ItemEnum.ARMA_LEVE, quantidade: 1, modificacoes: { LETAL: 1 },
                    emUso: true, inicial: true,
                }],
            },
        };
        expect(listarPendencias({ ficha, criacao })).toEqual([]);
    });

    it("confere o esquadrão, o atributo de escolha e o par do Híbrido", () => {
        const semColegas = montar({ comeco: ComecoAgenteEnum.ESQUADRAO });
        expect(listar(preencher(semColegas), semColegas, COMECO)).toHaveLength(1);
        const hibrido = montar({
            formacao: { classe: ClasseEnum.EXPERIMENTO_HIBRIDO, arquetipo: null },
        });
        expect(listar(preencher(hibrido), hibrido, AGENTE))
            .toEqual(["Falta escolher o atributo bônus."]);
        const repetido = { ...hibrido, bonus: [VIGOR, VIGOR] };
        expect(listar(preencher(repetido), repetido, AGENTE))
            .toEqual(["O Experimento Híbrido escolhe dois atributos diferentes."]);
        expect(listar(preencher(repetido), repetido, HABILIDADES))
            .toContain("Falta a Peculiaridade.");
    });

    it("confere os limites da criação e os pontos dos Níveis separados", () => {
        const criacao = montar({
            comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 2, prestigio: 6 },
            pontosLivres: pontos({ LUTA: 2, FORCA: 1, VIGOR: 1 }),
            pontosNiveis: pontos({ VIGOR: 1 }),
        });
        const base = preencher(criacao);
        const ficha = {
            ...base, escolhas: { ...base.escolhas, maestria: MaestriaEnum.MAO_PESADA },
        };
        expect(listar(base, criacao, ATRIBUTOS)).toEqual([
            "Na criação, um atributo vai até 3, e os demais, até 2.",
            "Falta distribuir 2 pontos dos Níveis.",
        ]);
        expect(listar(ficha, criacao, ATRIBUTOS).at(-1)).toMatch(/pede 6 em/);
    });

    it("conta o que falta numa ficha pronta", () => {
        const base = preencher(montar({}));
        const escrever = (escolhas: Partial<AgenteFichaDto["escolhas"]>) =>
            listarFaltasFicha({ ...base, escolhas: { ...base.escolhas, ...escolhas } });
        const nada = {
            habilidades: 0, peculiaridade: false, personalidade: false, origem: false,
        };
        expect(escrever({ nivel: 2, habilidades: [], personalidade: null, origem: null }))
            .toEqual({ ...nada, habilidades: 4, personalidade: true, origem: true });
        const daMesa = { nome: "Da mesa", custo: 0, texto: "" };
        expect(escrever({
            habilidades: [{ id: "a", personalizado: daMesa as never, nivel: 0 }],
            personalidade: { palavra: "Calmo", significado: "", estagios: [] },
            origem: {} as never,
        })).toEqual(nada);
        expect(escrever({ formacao: {
            classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null,
        } }).peculiaridade).toBe(true);
    });

    it("avisa do que ficou de outra formação e do dinheiro que não deu", () => {
        const criacao = montar({ dadosDinheiro: 4 });
        const base = preencher(criacao);
        const ficha: AgenteFichaDto = {
            ...base,
            escolhas: {
                ...base.escolhas,
                habilidades: [{ id: "a", habilidade: HabilidadeEnum.MUTAVEL, nivel: 3 }],
            },
            estado: { ...base.estado, dinheiro: -250 },
        };
        expect(listar(ficha, criacao, HABILIDADES)).toEqual(expect.arrayContaining([
            "Há habilidade de um Nível acima do 0.",
            expect.stringMatching(/^De outra formação: /),
        ]));
        expect(listar(ficha, criacao, EQUIPAMENTO)).toContain(
            "As compras passam do dinheiro em D$ 250.",
        );
        expect(listar(ficha, criacao, ORIGEM)).toEqual(["Falta a Origem."]);
    });
});
