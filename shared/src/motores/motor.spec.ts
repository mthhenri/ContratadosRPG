import { describe, expect, it } from "vitest";
import type { FichaResumoMotorMontarDto } from "../dtos/ficha";
import {
    CadenciaEnum, CenaTipoEnum, ClasseEnum, FormacaoBonusEnum, ItemCategoriaEnum, ModificacaoEfeitoTipoEnum,
    TipoFichaEnum, TipoMotorEnum,
} from "../enums";
import { MotorSemContaErro, obterMotor, type Motor } from "./motor";
import * as agente from "./v4/agente";
import * as cena from "./v4/cena";
import * as compras from "./v4/compras";
import * as criatura from "./v4/criatura";
import * as encontro from "./v4/encontro";
import * as identidade from "./v4/identidade";
import * as novoAgente from "./v4/novo-agente";
import * as npc from "./v4/npc";
import * as rolagem from "./v4/rolagem";
import { criarAtributos } from "./v5/_livro/atributos";
import { criarItem } from "./v5/_livro/itens";
import {
    ArquetipoEnum, ClasseEnum as ClasseV5Enum, CondicaoEnum, ItemEnum,
} from "./v5/enums";
import {
    criarFichaVazia, separarDados, type AgenteDadosDto, type AgenteEstadoDto,
} from "./v5/gravacao";

/** O que o combate da 5.0.0 já faz. O resto dos grupos avisa que ainda não existe. */
const CONTAS_PRONTAS_V5 = new Set([
    "ordenarIniciativa", "intercalarCadencia", "cenaTemIniciativa",
]);

const GRUPOS = ["ficha", "combate", "cena"] as const;

function contasDo(motor: Motor): [string, (...entradas: unknown[]) => unknown][] {
    return GRUPOS.flatMap((grupo) => Object.entries(motor[grupo])) as never;
}

const agenteComPorte = {
    tipo: TipoFichaEnum.JOGADOR,
    nome: "Agente de teste",
    dados: {
        classe: ClasseEnum.COMBATENTE, arquetipo: null, nivel: 3,
        atributos: { luta: 4, vigor: 3, destreza: 2 }, habilidades: [],
        estado: { vidaAtual: 10, energiaAtual: 5, vidaMaxima: 100, energiaMaxima: 50 },
        derivados: { defesa: 20, esquiva: 25, bloqueio: 26, contraAtaque: 24 },
        inventario: {
            itens: [],
            amplificadores: [
                { nome: "Vida", empilhamentos: 2 }, { nome: "Energia", empilhamentos: 2 },
                { nome: "Defesa", empilhamentos: 1 },
            ],
        },
    },
} as unknown as FichaResumoMotorMontarDto;

describe("obterMotor", () => {
    it.each([
        [TipoMotorEnum.V4, "4.1.4"],
        [TipoMotorEnum.V5, "5.0.0"],
    ])("entrega o motor %s, das regras %s", (codigo, versaoRegras) => {
        expect(obterMotor(codigo)).toMatchObject({ codigo, versaoRegras });
    });

    it.each(["", "v4", "V6", "4.1.4", "constructor", "__proto__", null, undefined])(
        "recusa %j em vez de cair na 4.1.4",
        (codigo) => {
            expect(() => obterMotor(codigo as TipoMotorEnum)).toThrow("Motor de regras desconhecido");
        },
    );
});

describe("motor V4", () => {
    const motor = obterMotor(TipoMotorEnum.V4);

    it("aponta para as próprias funções de motores/v4, sem cópia", () => {
        // Agente por último: `calcularEnergia` também existe para NPC, e a API usa a do agente.
        const contasV4: Record<string, unknown> = {
            ...cena, ...compras, ...criatura, ...encontro, ...identidade, ...novoAgente, ...npc,
            ...rolagem, ...agente,
        };
        // As duas que leem uma tabela, e não uma função pronta, têm teste próprio abaixo.
        const leituras = ["obterFormacao", "obterPontosMinimosMaestria"];
        const contas = contasDo(motor).filter(([nome]) => !leituras.includes(nome));
        expect(contas.length).toBeGreaterThan(25);
        for (const [nome, conta] of contas) {
            expect(conta, nome).toBe(contasV4[nome]);
        }
    });

    it("lê a Formação e o mínimo da Maestria das tabelas da 4.1.4", () => {
        for (const bonus of Object.values(FormacaoBonusEnum)) {
            expect(motor.ficha.obterFormacao(bonus)).toBe(identidade.FORMACOES[bonus]);
        }
        expect(motor.ficha.obterFormacao("INEXISTENTE" as FormacaoBonusEnum)).toBeUndefined();
        expect(motor.ficha.obterPontosMinimosMaestria()).toBe(agente.MAESTRIA_PONTOS_MINIMO);
    });

    it("resume o agente com os bônus de porte (Vida e Energia +1 por Nível a cada dois usos)", () => {
        expect(motor.resumirFicha(agenteComPorte)).toEqual({
            nome: "Agente de teste", nivel: 3, vidaAtual: 10, vidaMaxima: 103,
            energiaAtual: 5, energiaMaxima: 53, defesa: 21,
        });
    });

    it("resume a criatura sem Nível e sem Energia", () => {
        const ficha = {
            tipo: TipoFichaEnum.CRIATURA, nome: "Criatura de teste",
            dados: { vidaAtual: 40, vidaMaxima: 90, defesa: 17 },
        } as unknown as FichaResumoMotorMontarDto;
        expect(motor.resumirFicha(ficha)).toEqual({
            nome: "Criatura de teste", nivel: null, vidaAtual: 40, vidaMaxima: 90,
            energiaAtual: null, energiaMaxima: null, defesa: 17,
        });
    });

    it("resume o NPC com a Defesa do equipamento", () => {
        const ficha = {
            tipo: TipoFichaEnum.NPC, nome: "NPC de teste",
            dados: {
                nivel: 8, vidaAtual: 200, vidaMaxima: 245, energia: { atual: 12, maxima: 21 },
                defesaBase: 18, esquivar: 21, bloquear: 21,
                inventario: [{
                    nome: "Colete de Kevlar", categoria: ItemCategoriaEnum.PROTECOES,
                    custo: 0, peso: 0, quantidade: 1, guardada: false, equipado: true,
                    modificacoes: [{
                        nome: "Defensiva", empilhamentos: 1,
                        efeitos: [{
                            tipo: ModificacaoEfeitoTipoEnum.DEFESA, variante: "Defesa", valor: 2,
                        }],
                    }],
                }],
            },
        } as unknown as FichaResumoMotorMontarDto;
        expect(motor.resumirFicha(ficha)).toEqual({
            nome: "NPC de teste", nivel: 8, vidaAtual: 200, vidaMaxima: 245,
            energiaAtual: 12, energiaMaxima: 21, defesa: 20,
        });
    });
});

/** Um Combatente Vanguarda de Nível 7 com colete, como a API o grava. */
function criarDadosV5(estado: Partial<AgenteEstadoDto>): AgenteDadosDto {
    const vazia = criarFichaVazia("Agente de teste");
    return separarDados({
        ...vazia,
        escolhas: {
            ...vazia.escolhas,
            formacao: { classe: ClasseV5Enum.COMBATENTE, arquetipo: ArquetipoEnum.VANGUARDA },
            nivel: 7,
            atributos: criarAtributos({ VIGOR: 4, DESTREZA: 6 }),
            itens: [criarItem(ItemEnum.COLETE_TATICO, { modificacoes: { AJUSTADA: 2 } })],
        },
        estado: { ...vazia.estado, energiaAtual: 12, ...estado },
    });
}

describe("motor V5", () => {
    const motor = obterMotor(TipoMotorEnum.V5);

    it("resume o agente pelas contas da 5.0.0", () => {
        const dados = criarDadosV5({ vidaAtual: 500 });
        // Vida 97 do exemplo do livro, mais 7 do Tanque; a atual não passa da máxima.
        expect(motor.resumirFicha({
            tipo: TipoFichaEnum.JOGADOR, nome: "Agente de teste", dados: dados as never,
        })).toEqual({
            nome: "Agente de teste", nivel: 7, vidaAtual: 104, vidaMaxima: 104,
            energiaAtual: 12, energiaMaxima: 50, defesa: 18,
        });
    });

    it.each([TipoFichaEnum.CRIATURA, TipoFichaEnum.NPC])("ainda não resume %s", (tipo) => {
        expect(() => motor.resumirFicha({ tipo, nome: "Teste", dados: {} as never }))
            .toThrow(MotorSemContaErro);
    });

    it("tem os mesmos grupos de contas da V4 e avisa que ainda não os calcula", () => {
        const contas = contasDo(motor);
        expect(contas.map(([nome]) => nome))
            .toEqual(contasDo(obterMotor(TipoMotorEnum.V4)).map(([nome]) => nome));
        for (const [nome, conta] of contas) {
            if (CONTAS_PRONTAS_V5.has(nome)) continue;
            expect(() => conta(), nome).toThrow(MotorSemContaErro);
            expect(() => conta(), nome).toThrow(`O motor 5.0.0 ainda não calcula "${nome}"`);
        }
    });

    it("mostra o agente em jogo com reações, Iniciativa e condições", () => {
        const dados = criarDadosV5({
            vidaAtual: 0, condicoes: [{ id: "a", condicao: CondicaoEnum.MORRENDO }],
        });
        // Morrendo deixa Inconsciente, que deixa Vulnerável: a Defesa e as reações já vêm com isso.
        const { defesa, ...agente } = motor.resumirAgenteEmJogo!(dados as never);
        expect(agente).toEqual({
            nivel: 7, vidaAtual: 0, vidaMaxima: 104, energiaAtual: 12, energiaMaxima: 50,
            esquiva: defesa + 6, bloqueio: defesa + 4, destreza: 6,
            dadoExtraIniciativa: 0, iniciativaBonus: 0,
            morrendo: true, machucado: true, inconsciente: true, sobrecarregado: false,
            classe: "COMBATENTE", arquetipo: "VANGUARDA", prestigio: 0, personalidade: null,
            origemNome: null,
        });
    });

    it("no combate, junta as condições da ficha e a rerolagem dos Sentidos", () => {
        const dados = criarDadosV5({ condicoes: [
            { id: "a", condicao: CondicaoEnum.SANGRAMENTO, turnos: 3, acumulos: 2, faces: 6 },
        ] });
        expect(motor.resumirAgenteEmCombate!(dados)).toMatchObject({
            nivel: 7, destreza: 6, rerolagensIniciativa: 1,
            condicoes: [{ nome: "Sangramento", rodadasRestantes: 3, acumulos: 2, faces: 6 }],
        });
        expect(obterMotor(TipoMotorEnum.V4).resumirAgenteEmCombate).toBeNull();
    });

    it("marca o dano que falta só no turno do agente, e até ele ser cobrado", () => {
        const condicoes = [
            { id: "a", condicao: CondicaoEnum.SANGRAMENTO, acumulos: 2, faces: 6 },
            { id: "b", condicao: CondicaoEnum.LENTO },
        ];
        const pendentes = (estado: object) => motor.resumirAgenteEmCombate!(
            criarDadosV5({ condicoes, ...estado }),
        ).condicoes.map(({ danoPendente }) => danoPendente ?? false);
        expect(pendentes({})).toEqual([false, false]);
        expect(pendentes({ emTurno: true })).toEqual([true, false]);
        expect(pendentes({ emTurno: true, usos: [{ id: "a", turno: 1, cena: 0, missao: 0 }] }))
            .toEqual([false, false]);
    });

    it("só a Investigação não tem ordem de turnos: a Resistência passou a ter", () => {
        const { cenaTemIniciativa } = motor.cena;
        expect(Object.values(CenaTipoEnum).filter((tipo) => !cenaTemIniciativa(tipo)))
            .toEqual([CenaTipoEnum.INVESTIGACAO]);
    });

    it("põe o combate na ordem do livro da 5.0.0, com um turno para cada um", () => {
        const criar = (id: number, iniciativa: number, destreza: number, ehJogador?: boolean) =>
            ({ id, iniciativa, destreza, ehJogador, cadencia: CadenciaEnum.SINGULAR });
        const { ordenarIniciativa, intercalarCadencia } = motor.combate;
        const ordem = intercalarCadencia(ordenarIniciativa([
            criar(1, 30, 0, true), criar(2, 12, 3), criar(3, 12, 3, true), criar(4, 12, 5),
            criar(5, 20, 1, true),
        ]));
        expect(ordem).toEqual([5, 4, 3, 2, 1].map((combatenteId) =>
            ({ combatenteId, ocorrencia: 1 })));
    });
});
