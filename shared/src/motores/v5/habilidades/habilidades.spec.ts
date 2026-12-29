import { describe, expect, it } from "vitest";

import { repetirAtributo } from "../atributos";
import { BaseAgente, escreverFormula, type BonusDto as Bonus } from "../comum";
import { CalculadorAtaque, calcularDanoSoco, type AtaqueArma } from "../dano";
import { CalculadorDefesa } from "../defesa";
import {
    ArquetipoEnum, AtributoEnum, ClasseEnum, GrupoHabilidadeEnum, HabilidadeEnum, ItemEnum,
    MaestriaEnum, MelhoriaNivelEnum, ReacaoEnum, TipoDanoEnum,
} from "../enums";
import { CalculadorEquipamento } from "../equipamento";
import { CalculadorEnergia, CalculadorVida } from "../saude";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerSecao } from "../_livro/livro";
import { validarMutacoes } from "./bonus";
import { CalculadorEfeito, type EfeitoAtivo } from "./calculador-efeito";
import { CalculadorEfeitosAtaque, type EntradaEfeitosAtaque } from "./calculador-efeitos-ataque";
import { CalculadorHabilidade } from "./calculador-habilidade";
import { CalculadorPassivas, type PassivasAgente } from "./calculador-passivas";
import { ConferidorMelhorias, type EscolhaNivel } from "./conferidor-melhorias";
import {
    conferirMelhorias, contarFortificacoes, escolherNivelHabilidade,
    listarHabilidadesDisponiveis, obterCamadaHabilidade, obterHabilidadeInicial,
} from "./escolhas";
import { calcularDtArremesso, dividirCondicaoEnxerto, dividirDanoConexao } from "./experimentos";
import { HABILIDADES, nomearGrupo, NOME_MOMENTO } from "./habilidades.dados";
import type { MutacaoDto } from "./habilidades.dtos";
import { calcularFraquezas } from "./mutacoes";
import { calcularCustoHabilidade, calcularNumerosHabilidade } from "./numeros";

const H = HabilidadeEnum;

const SECAO_DO_GRUPO: Readonly<Record<GrupoHabilidadeEnum, string>> = {
    GERAL: "Habilidades Gerais",
    COMBATENTE: "Combatente", ESPECIALISTA: "Especialista", SUPORTE: "Suporte",
    GUERREIRO: "Guerreiro", ARTILHEIRO: "Artilheiro", VANGUARDA: "Vanguarda",
    ENGENHEIRO: "Engenheiro", ASSASSINO: "Assassino", ANALISTA: "Analista",
    PARAMEDICO: "Paramédico", DIPLOMATA: "Diplomata", COMANDANTE: "Comandante",
    EXPERIMENTO_BESTIAL: "Experimento Bestial",
    EXPERIMENTO_ARTIFICIAL: "Experimento Artificial",
    EXPERIMENTO_HIBRIDO: "Experimento Híbrido",
};

/** Marcações `**◆ Nome** [Momento · custo E]` da seção, sem as dos títulos menores que ela. */
function lerHabilidadesDoLivro(grupo: GrupoHabilidadeEnum): readonly string[] {
    const linhas = lerSecao(SECAO_DO_GRUPO[grupo]);
    const fim = linhas.findIndex((linha) => linha.startsWith("#"));
    return linhas.slice(0, fim < 0 ? undefined : fim)
        .map((linha) => /^\*\*◆ (.+?)\*\* \[(.+?)\]/.exec(linha))
        .filter((achado) => achado !== null && achado[1] !== "Peculiaridade")
        .map((achado) => `${achado![1]} [${achado![2]}]`);
}

describe("HABILIDADES — livro, a lista inteira", () => {
    it.each(Object.values(GrupoHabilidadeEnum))("%s é igual ao livro", (grupo) => {
        const doMotor = Object.values(HABILIDADES).filter((item) => item.grupo === grupo)
            .map(({ nome, custo, momento, inicial }) => {
                const energia = custo ?? (nome === "Sempre Preparado" ? "peso × 2" : "Intelecto ÷ 2 + 1");
                const tag = momento ? `${NOME_MOMENTO[momento]} · ` : "";
                return `${nome}${inicial ? " (inicial)" : ""} [${tag}${energia} E]`;
            });
        expect(doMotor).toEqual(lerHabilidadesDoLivro(grupo));
        expect(doMotor.length).toBeGreaterThan(4);
    });
});

const GUERREIRO = { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO };
const BESTIAL = { classe: ClasseEnum.EXPERIMENTO_BESTIAL };

describe("nomearGrupo", () => {
    it.each(Object.values(GrupoHabilidadeEnum))("%s tem o nome do livro", (grupo) => {
        expect(nomearGrupo(grupo)).toBe(SECAO_DO_GRUPO[grupo].replace("Habilidades Gerais", "Geral"));
    });
});

describe("escolhas — livro, Níveis e Melhorias de Agente", () => {
    it("separa o que é próprio, geral, de fora e proibido", () => {
        const guerreiro = (habilidade: HabilidadeEnum) =>
            obterCamadaHabilidade(habilidade, GUERREIRO);
        const bestial = (habilidade: HabilidadeEnum) => obterCamadaHabilidade(habilidade, BESTIAL);
        expect(guerreiro(H.RUPTURA)).toBe("PROPRIA");
        expect(guerreiro(H.COLADO)).toBe("PROPRIA");
        expect(guerreiro(H.EVASAO)).toBe("GERAL");
        expect(guerreiro(H.PISTOLEIRO)).toBe("OUTRA");
        expect(guerreiro(H.COMPETENTE)).toBe("OUTRA");
        expect(guerreiro(H.GATUNO)).toBeNull();
        expect(guerreiro(H.REGENERACAO)).toBeNull();
        expect(guerreiro(H.TANQUE)).toBeNull();
        expect(bestial(H.REGENERACAO)).toBe("PROPRIA");
        expect(bestial(H.RUPTURA)).toBe("PROPRIA");
        expect(bestial(H.COLADO)).toBe("OUTRA");
        expect(bestial(H.PANE)).toBeNull();
    });

    it("a melhoria de classe também mostra as gerais, pela troca; a de fora, não", () => {
        const { CLASSE_OU_ARQUETIPO, OUTRA_CLASSE_OU_ARQUETIPO } = MelhoriaNivelEnum;
        const deClasse = listarHabilidadesDisponiveis(CLASSE_OU_ARQUETIPO, GUERREIRO);
        expect(deClasse).toContain(H.COLADO);
        expect(deClasse).toContain(H.EVASAO);
        expect(deClasse).not.toContain(H.PISTOLEIRO);
        const deFora = listarHabilidadesDisponiveis(OUTRA_CLASSE_OU_ARQUETIPO, GUERREIRO);
        expect(deFora).toContain(H.PISTOLEIRO);
        expect(deFora).not.toContain(H.EVASAO);
    });

    it("cada formação tem a inicial dela", () => {
        expect(obterHabilidadeInicial(GUERREIRO)).toBe(H.FORCA_BRUTA);
        expect(obterHabilidadeInicial(BESTIAL)).toBe(H.MUSCULATURA_DE_IMPACTO);
    });

    const escolhas = (...niveis: readonly (readonly HabilidadeEnum[])[]): EscolhaNivel[] =>
        niveis.map((habilidades, nivel) => ({ nivel, habilidades }));
    const validar = (nivel: number, itens: readonly EscolhaNivel[]): readonly string[] =>
        new ConferidorMelhorias({ ...GUERREIRO, nivel, escolhas: itens }).listarProblemas();

    it("aceita as três formas de começar", () => {
        expect(validar(0, escolhas([H.RUPTURA, H.COLADO]))).toEqual([]);
        expect(validar(0, escolhas([H.EVASAO, H.LABIA, H.GUARDA, H.MIMADO]))).toEqual([]);
        expect(validar(0, escolhas([H.RUPTURA, H.LABIA, H.GUARDA]))).toEqual([]);
        expect(validar(0, escolhas([H.RUPTURA]))).toHaveLength(1);
        expect(validar(0, escolhas([H.PISTOLEIRO, H.COLADO]))).toHaveLength(1);
    });

    it("diz como está cada Nível e o que ainda cabe", () => {
        const conferir = (nivel: number, itens: readonly EscolhaNivel[]) =>
            conferirMelhorias({ ...GUERREIRO, nivel, escolhas: itens })
                .map(({ situacao, cabem }) => [situacao, cabem.join()]);
        expect(conferir(2, [])).toEqual([
            ["FALTA", "PROPRIA,GERAL"], ["FALTA", "PROPRIA,GERAL"], ["FALTA", "GERAL"],
        ]);
        expect(conferir(2, escolhas([H.RUPTURA, H.LABIA], [H.EVASAO], [H.GUARDA, H.FINTAR])))
            .toEqual([["FALTA", "GERAL"], ["FALTA", "GERAL"], ["SOBRA", ""]]);
        expect(conferir(7, []).at(-1)).toEqual(["FECHADA", "PROPRIA,GERAL"]);
        const faltam = (nivel: number, itens: readonly EscolhaNivel[]) =>
            conferirMelhorias({ ...GUERREIRO, nivel, escolhas: itens }).map((um) => um.faltam);
        expect(faltam(2, [])).toEqual([2, 1, 1]);
        // Com uma geral no Nível 0, fecha com uma própria e outra geral.
        expect(faltam(2, escolhas([H.LABIA], [H.EVASAO], [H.GUARDA, H.FINTAR]))).toEqual([2, 1, 0]);
        expect(faltam(7, []).at(-1)).toBe(0);
        const daMesa = [{ nivel: 1, habilidades: [], personalizadas: 1 }];
        expect(conferir(1, daMesa)[1][0]).toBe("FECHADA");
        expect(contarFortificacoes({
            nivel: 7, escolhas: [{ nivel: 7, habilidades: [], personalizadas: 1 }],
        })).toBe(0);
    });

    it("põe a habilidade nova onde ela falta, primeiro sem troca", () => {
        const escolher = (habilidade: HabilidadeEnum, nivel: number, ...itens: HabilidadeEnum[][]) =>
            escolherNivelHabilidade({
                ...GUERREIRO, habilidade, nivel, escolhas: escolhas(...itens),
            });
        expect(escolher(H.EVASAO, 2)).toBe(2);
        expect(escolher(H.EVASAO, 1)).toBe(0);
        expect(escolher(H.RUPTURA, 2, [H.COLADO, H.EMENDAR])).toBe(1);
        expect(escolher(H.PISTOLEIRO, 4)).toBeNull();
        expect(escolher(H.PISTOLEIRO, 5)).toBe(5);
        expect(escolher(H.SOMBRA, 20)).toBeNull();
        const cheio = [[H.RUPTURA, H.COLADO], [H.SACUDIR], [H.EVASAO], [H.EMENDAR], [H.LABIA],
            [H.PISTOLEIRO], [H.GOLPE_CERTEIRO]];
        expect(escolher(H.COURO_GROSSO, 7, ...cheio)).toBeNull();
    });

    it("aceita as trocas e não aceita o sentido contrário", () => {
        const base = [
            [H.RUPTURA, H.COLADO], [H.SACUDIR], [H.EVASAO], [H.LABIA, H.GUARDA], [H.MIMADO],
            [H.PISTOLEIRO], [H.EMENDAR],
        ];
        expect(validar(6, escolhas(...base))).toEqual([]);
        expect(validar(7, escolhas(...base, []))).toEqual([]);
        expect(validar(7, escolhas(...base, [H.COURO_GROSSO]))).toEqual([]);
        expect(validar(7, escolhas(...base, [H.FINTAR, H.GOLPE_CRITICO]))).toEqual([]);
        expect(validar(7, escolhas(...base, [H.FINTAR]))).toHaveLength(1);
        expect(validar(2, escolhas([H.RUPTURA, H.COLADO], [H.SACUDIR], [H.EMENDAR])))
            .toHaveLength(1);
        expect(contarFortificacoes({ nivel: 7, escolhas: escolhas(...base, []) })).toBe(1);
        expect(contarFortificacoes({ nivel: 7, escolhas: escolhas(...base, [H.FINTAR]) })).toBe(0);
        expect(contarFortificacoes({ nivel: 14, escolhas: [] })).toBe(2);
    });

    it("acusa repetida, proibida e de Nível que ainda não chegou", () => {
        expect(validar(1, escolhas([H.RUPTURA, H.COLADO], [H.COLADO]))).toHaveLength(1);
        expect(validar(0, escolhas([H.RUPTURA, H.GATUNO]))).toHaveLength(2);
        expect(validar(0, escolhas([H.RUPTURA, H.COLADO], [H.SACUDIR]))).toHaveLength(1);
    });
});

const atributos = criarAtributos({
    FORCA: 5, VIGOR: 4, DESTREZA: 5, INTELECTO: 3, SOCIAL: 2, PONTARIA: 4, VONTADE: 6, LUTA: 2,
});

const criarBase = (bonus: readonly Bonus[]): BaseAgente => new BaseAgente(7, atributos, { bonus });

describe("calcularNumerosHabilidade — livro, a descrição de cada habilidade", () => {
    const numeros = (
        habilidade: HabilidadeEnum, atributoAtaque?: AtributoEnum,
    ): readonly (number | string)[] =>
        calcularNumerosHabilidade({ habilidade, atributos, nivel: 7, atributoAtaque })
            .map(({ valor }) => ("total" in valor ? valor.total : escreverFormula(valor)));

    it.each([
        [H.COURO_GROSSO, [7]], [H.EVASAO, [8]], [H.VEM_PRA_CIMA, [20]], [H.GOLPE_CERTEIRO, [2]],
        [H.FORCA_BRUTA, [10]], [H.PISTOLEIRO, [10]], [H.VIGILIA, [3]],
        [H.INTERFERENCIA_CALCULADA, [1]], [H.REFORCO, [1]], [H.INCENTIVO, [4]],
        [H.AUTOPRESERVACAO, [6]], [H.ANALISE_TATICA, [3]], [H.EXTRAIR_POTENCIAL, [3]],
        [H.MUSCULATURA_DE_IMPACTO, [4]], [H.ARREMESSO_BRUTAL, [5, 27]],
        [H.CARAPACA_EXCESSIVA, [20]], [H.REGENERACAO, ["4D4 + 7"]], [H.SALTO_BESTIAL, [5, "2D8"]],
        [H.MEMORIA_PERFEITA, [3]], [H.COLAPSO, [4, 23]], [H.DESCARGA_ELETRICA, ["3D4", 23]],
        [H.PANE, [23]], [H.ESTATICA, [23]], [H.TRANSFUSAO, [15, 30]], [H.EXOESQUELETO, [6]],
        [H.MUTAVEL, [8]], [H.ESFORCO_EXTRA, [3, 9]], [H.REPOSICIONAR, [2]],
        [H.RESISTIR_A_DOR, [4, 8]], [H.SANGUE_FRIO, [9]], [H.LABIA, []],
    ] as const)("%s", (habilidade, esperado) => {
        expect(numeros(habilidade)).toEqual(esperado);
    });

    it("as de ataque usam o atributo do teste, inclusive o trocado", () => {
        expect(numeros(H.GOLPE_ESMAGADOR, AtributoEnum.PONTARIA)).toEqual([12]);
        expect(numeros(H.RUPTURA, AtributoEnum.LUTA)).toEqual([2, 4]);
        expect(numeros(H.RUPTURA)).toEqual([]);
    });

    it("não passa de 0 para baixo com atributo negativo", () => {
        const [reducao] = calcularNumerosHabilidade({
            habilidade: H.COURO_GROSSO, atributos: criarAtributos({ VIGOR: -1 }), nivel: 0,
        });
        expect(reducao.valor).toMatchObject({ total: 0 });
    });
});

describe("custos com conta própria", () => {
    const custo = (habilidade: HabilidadeEnum, extra = {}): number =>
        calcularCustoHabilidade({ habilidade, atributos, ...extra });

    it("segue a descrição", () => {
        expect(custo(H.RUPTURA)).toBe(3);
        expect(custo(H.SEMPRE_PREPARADO, { pesoItem: 0.5 })).toBe(2);
        expect(custo(H.SEMPRE_PREPARADO, { pesoItem: 2 })).toBe(4);
        expect(custo(H.MEMORIA_PERFEITA)).toBe(2);
        expect(custo(H.MEMORIA_PERFEITA, { rerolagens: 3 })).toBe(5);
        expect(custo(H.CLASSIFICACAO_DE_CAMPO)).toBe(2);
        expect(custo(H.CLASSIFICACAO_DE_CAMPO, { segundoUso: true })).toBe(4);
        const podeSacar = (pesoItem: number, intelecto: number): boolean =>
            new CalculadorHabilidade(new BaseAgente(0, repetirAtributo(intelecto)))
                .podeSacarPreparado(pesoItem);
        expect(podeSacar(2.2, 3)).toBe(true);
        expect(podeSacar(2.2, 2)).toBe(false);
        expect(podeSacar(4, 6)).toBe(false);
    });

    it("Arremesso Brutal, Conexão Bizarra e Enxerto", () => {
        expect([-2, 0, 1, 3].map((portesAcima) => calcularDtArremesso(27, portesAcima)))
            .toEqual([33, 27, 27, 21]);
        expect(dividirDanoConexao({ dano: 15, resistenciaDano: 3, resistenciaMental: 2 }))
            .toEqual({ aliado: 7, conectado: 5 });
        expect(dividirDanoConexao({
            dano: 15, resistenciaDano: 3, resistenciaMental: 2, danoMental: true,
        })).toEqual({ aliado: 7, conectado: 6 });
        expect(dividirCondicaoEnxerto({ turnos: 3, acumulos: 5 }))
            .toEqual({ turnos: 1, acumulos: 2 });
        expect(dividirCondicaoEnxerto({ turnos: 1, acumulos: 5 })).toBeNull();
        expect(dividirCondicaoEnxerto({ turnos: 3, acumulos: 1 })).toBeNull();
        /** De controle, não acumula; sem duração em turnos, passa inteira. */
        expect(dividirCondicaoEnxerto({ turnos: 2, acumulos: null }))
            .toEqual({ turnos: 1, acumulos: null });
        const caido = { turnos: null, acumulos: null };
        expect(dividirCondicaoEnxerto(caido)).toEqual(caido);
    });

    it("o Fora de Ritmo soma 1 E em cada habilidade paga, e pode passar de 6", () => {
        const custar = (habilidade: HabilidadeEnum, foraDeRitmo: number): number =>
            calcularCustoHabilidade({ habilidade, atributos, foraDeRitmo });
        expect(custar(H.ABRIR_CABECAS, 2)).toBe(4);
        expect(custar(H.PAIOL, 2)).toBe(0);
    });

    it("a Carta na Mesa mostra a DT de Social", () => {
        const [{ valor }] = calcularNumerosHabilidade({
            habilidade: H.CARTA_NA_MESA, nivel: 7, atributos: criarAtributos({ SOCIAL: 3 }),
        });
        expect(valor).toMatchObject({ total: 23 });
    });
});

describe("CalculadorPassivas — livro, passivas e Maestrias", () => {
    const listarBonus = (passivas: PassivasAgente, machucado?: boolean): readonly Bonus[] =>
        new CalculadorPassivas(atributos, passivas).listarBonus(machucado);

    it("o Tanque dá Vida por Nível, em qualquer momento, e +1 em cada proteção", () => {
        const tanque = new CalculadorPassivas(atributos, { habilidades: [H.TANQUE] });
        const vida = (nivel: number, bonus = tanque.listarBonus()): number => new CalculadorVida(
            new BaseAgente(nivel, repetirAtributo(4), { bonus }), ClasseEnum.COMBATENTE,
        ).calcularMaxima().total;
        expect(vida(7) - vida(7, [])).toBe(7);
        expect(tanque.listarResistenciaItens()).toEqual([{ origem: "Tanque", valor: 1 }]);
        const equipamento = new CalculadorEquipamento({
            itens: [criarItem(ItemEnum.ARMADURA_PESADA), criarItem(ItemEnum.ESCUDO_PESADO)],
            resistenciaPorItem: tanque.listarResistenciaItens(),
        });
        const { tipos } = new CalculadorDefesa(criarBase(equipamento.listarBonus()))
            .calcularResistencias();
        expect(tipos.FISICO.total).toBe(11);
    });

    it("Autopreservação só Machucado; Casca Grossa e Força Interior sempre", () => {
        const defesa = (machucado: boolean): number => new CalculadorDefesa(
            criarBase(listarBonus({ habilidades: [H.AUTOPRESERVACAO] }, machucado)),
        ).calcularDefesa().total;
        expect([defesa(false), defesa(true)]).toEqual([17, 23]);
        const comMaestria = (maestria: MaestriaEnum) =>
            criarBase(listarBonus({ habilidades: [], maestria }));
        expect(new CalculadorDefesa(comMaestria(MaestriaEnum.CASCA_GROSSA))
            .calcularResistencias().dano.total).toBe(4);
        expect(new CalculadorEnergia(
            comMaestria(MaestriaEnum.FORCA_INTERIOR), ClasseEnum.COMBATENTE,
        ).calcularLimiteGasto().total).toBe(12);
    });

    it("as mutações sobem um lado e descem o outro", () => {
        const mutacoes: readonly MutacaoDto[] = [
            { tipo: "MENTE", ganho: AtributoEnum.SOCIAL, perda: AtributoEnum.LUTA },
            { tipo: "CORPO", ganho: TipoDanoEnum.FISICO, perda: TipoDanoEnum.QUIMICO },
        ];
        const bonus = listarBonus({ habilidades: [H.MUTAVEL], mutacoes });
        expect(bonus.map(({ valor }) => valor)).toEqual([1, -1, 8]);
        expect(calcularFraquezas(mutacoes, 4)).toEqual({ QUIMICO: 8 });
        expect(validarMutacoes(mutacoes)).toEqual([]);
        expect(validarMutacoes([...mutacoes, mutacoes[0]])).toHaveLength(1);
        expect(validarMutacoes([
            { tipo: "CORPO", ganho: TipoDanoEnum.QUIMICO, perda: TipoDanoEnum.BALISTICO },
        ])).toHaveLength(1);
    });
});

describe("CalculadorEfeito — livro, efeitos por um tempo", () => {
    const autor = { atributos, nivel: 7 };
    const total = (efeito: EfeitoAtivo): readonly number[] =>
        new CalculadorEfeito(efeito).listarBonus().map(({ valor }) => valor);

    it("usa os atributos de quem usou a habilidade", () => {
        expect(total({ efeito: H.EXOESQUELETO, autor })).toEqual([6, 6]);
        expect(total({ efeito: H.RESISTIR_A_DOR, autor })).toEqual([4]);
        expect(total({ efeito: H.RESISTIR_A_DOR, autor, machucado: true })).toEqual([8]);
        expect(total({ efeito: H.INTERFERENCIA_CALCULADA, autor })).toEqual([1]);
        expect(total({ efeito: H.INSPIRADOR_NATO, autor })).toEqual([2, 2]);
        expect(total({ efeito: H.MURALHA, autor })).toEqual([2]);
        expect(total({ efeito: H.RECUAR, autor, rolado: 3 })).toEqual([3]);
        expect(total({ efeito: H.VEM_PRA_CIMA, autor })).toEqual([-5]);
        expect(total({ efeito: MaestriaEnum.FOGO_DE_COBERTURA, autor })).toEqual([2]);
        expect(total({ efeito: MaestriaEnum.CURATIVO_REFORCADO, autor })).toEqual([1]);
        expect(total({ efeito: H.LABIA, autor })).toEqual([]);
        const tiposDano = [TipoDanoEnum.FISICO, TipoDanoEnum.BALISTICO];
        expect(total({ efeito: H.REFORCO, autor, tiposDano })).toEqual([1, 1]);
    });

    it("a Fúria e o Extrair Potencial seguem a escolha", () => {
        const furia = H.MUSCULATURA_DE_IMPACTO;
        expect(total({
            efeito: furia, autor, furia: { uso: "RESISTENCIA", pontos: 2 },
            tiposDano: [TipoDanoEnum.FISICO],
        })).toEqual([6]);
        expect(total({ efeito: furia, autor, furia: { uso: "DEFESA", pontos: 4 } })).toEqual([2]);
        const potencial = (tipo: "DEFESA" | "RESISTENCIA" | "GASTO" | "DESLOCAMENTO") =>
            total({ efeito: H.EXTRAIR_POTENCIAL, autor, potencial: { tipo } })[0];
        expect([
            potencial("DEFESA"), potencial("RESISTENCIA"), potencial("GASTO"),
            potencial("DESLOCAMENTO"),
        ]).toEqual([1, 2, 2, 1]);
    });

    it("a Guarda sobe só a reação escolhida", () => {
        const guarda = new CalculadorEfeito({
            efeito: H.GUARDA, autor, reacao: ReacaoEnum.BLOQUEAR,
        });
        const defesa = new CalculadorDefesa(criarBase(guarda.listarBonus()));
        expect(defesa.calcularBloquear().total).toBe(17 + 4 + 2);
        expect(defesa.calcularEsquivar().total).toBe(17 + 5);
    });
});

describe("CalculadorEfeitosAtaque — livro, Usando Habilidades", () => {
    const efeitos = (
        item: ItemEnum | null, dto: Partial<EntradaEfeitosAtaque>, modificacoes = {},
    ) => new CalculadorEfeitosAtaque({
        atributos, conhecidas: [], usadas: [], ...dto,
        ...(item && { ataque: { arma: criarItem(item, { modificacoes }), atributos } }),
    }).calcular();
    const usar = (...habilidades: readonly HabilidadeEnum[]) =>
        ({ usadas: habilidades.map((habilidade) => ({ habilidade })) });
    const escrever = (
        item: ItemEnum, dto: Partial<EntradaEfeitosAtaque>, modificacoes = {},
    ): string => {
        const { parcelasDano } = efeitos(item, dto, modificacoes);
        const ataque = new CalculadorAtaque({
            arma: criarItem(item, { modificacoes }), atributos,
        });
        return escreverFormula(ataque.calcularDano(parcelasDano).formula);
    };

    it("no Acessório de quem não tem dado no Corpo, nada soma um dado", () => {
        const fraco = criarAtributos({ FORCA: 0, VIGOR: 1 });
        const arma = criarItem(ItemEnum.ACESSORIO_DE_COMBATE);
        const situacao = {
            conhecidas: [], usadas: [], flanqueando: true, alvoFragil: true, atributos: fraco,
        };
        const somar = (ataque: AtaqueArma) =>
            new CalculadorEfeitosAtaque({ ...situacao, ataque }).calcular().parcelasDano;
        expect(somar({ arma, atributos: fraco })).toEqual([]);
        expect(somar({ arma, atributos })).toHaveLength(2);
    });

    it("o dado da habilidade é o atual da arma, não o da base", () => {
        expect(escrever(ItemEnum.PISTOLA, usar(H.ABRIR_CABECAS), { POTENCIA: 2, CALIBRE: 1 }))
            .toBe("2D8 + 1D6");
    });

    it("Força Bruta só no corpo a corpo, Pistoleiro só à distância", () => {
        expect(escrever(ItemEnum.ARMA_GRANDE, usar(H.FORCA_BRUTA, H.PISTOLEIRO))).toBe("2D8 + 15");
        expect(escrever(ItemEnum.PISTOLA, usar(H.FORCA_BRUTA, H.PISTOLEIRO))).toBe("1D6 + 10");
    });

    it("troca o atributo do teste, e o que usa o atributo acompanha", () => {
        const { atributoTeste, valorTeste, resistenciaIgnorada } = efeitos(
            ItemEnum.PISTOLA, usar(H.ESTILO_LIVRE, H.ATAQUE_CALCULADO, H.GOLPE_ESMAGADOR),
        );
        expect(atributoTeste).toBe(AtributoEnum.DESTREZA);
        expect(valorTeste[0].valor).toBe(5);
        expect(resistenciaIgnorada[0].valor).toBe(15);
        expect(efeitos(ItemEnum.PISTOLA, usar(H.JOGO_DE_CORPO)).atributoTeste)
            .toBe(AtributoEnum.PONTARIA);
        expect(efeitos(ItemEnum.ARMA_LEVE, usar(H.JOGO_DE_CORPO)).atributoTeste)
            .toBe(AtributoEnum.VIGOR);
    });

    it("soma margem, dado e valor conforme a escolha", () => {
        const dto = {
            usadas: [
                { habilidade: H.GOLPE_CRITICO }, { habilidade: H.TREINAMENTO_AVANCADO },
                { habilidade: H.NA_BASE_DO_ODIO, escolha: "VALOR" as const },
                { habilidade: H.ANALISE_TATICA, escolha: "VALOR" as const },
                { habilidade: H.RICOCHETE }, { habilidade: H.MARCAR_ALVO },
            ],
        };
        const calculado = efeitos(ItemEnum.PISTOLA, { ...dto, naMira: true });
        expect(calculado.margemCritico).toBe(3);
        expect(calculado.valorTeste.map(({ valor }) => valor)).toEqual([2]);
        expect(calculado.dadosTeste.map(({ valor }) => valor)).toEqual([1, -1, 1]);
        expect(calculado.parcelasDano).toEqual([]);
        expect(efeitos(ItemEnum.PISTOLA, dto).margemCritico).toBe(2);
    });

    it("passivas, Maestrias e Ponto Fraco entram sozinhos", () => {
        const queima = { conhecidas: [H.QUEIMA_ROUPA], adjacente: true };
        expect(escrever(ItemEnum.PISTOLA, queima)).toBe("2D6");
        expect(escrever(ItemEnum.ARMA_LEVE, queima)).toBe("2D3 + 5");
        for (const item of [ItemEnum.ESCUDO_MEDIO, ItemEnum.ARMA_LEVE]) {
            const arremessado = { arma: criarItem(item), atributos, arremesso: true };
            expect(efeitos(null, { ...queima, ataque: arremessado }).parcelasDano).toEqual([]);
        }
        expect(escrever(ItemEnum.PISTOLA, { intelectoPontoFraco: 7 })).toBe("1D6 + 3");
        const limpo = { maestria: MaestriaEnum.TIRO_LIMPO };
        expect(efeitos(ItemEnum.PISTOLA, limpo).resistenciaIgnorada[0].valor).toBe(4);
        expect(efeitos(ItemEnum.ARMA_LEVE, limpo).resistenciaIgnorada).toEqual([]);
        expect(escrever(ItemEnum.ARMA_LEVE, { maestria: MaestriaEnum.PESO_DO_CORPO }))
            .toBe("1D8 + 2D3 + 5");
    });

    it("com o atributo negativo, o bônus da habilidade é 0 e não vira penalidade", () => {
        const fracos = criarAtributos({ FORCA: -1, DESTREZA: -2, LUTA: -1, PONTARIA: -1 });
        const usar = (item: ItemEnum, habilidade: HabilidadeEnum) =>
            efeitos(item, { atributos: fracos, usadas: [{ habilidade }] });
        const { valorTeste } = usar(ItemEnum.ARMA_LEVE, H.ATAQUE_CALCULADO);
        const { parcelasDano: bruta } = usar(ItemEnum.ARMA_LEVE, H.FORCA_BRUTA);
        const { parcelasDano: pistoleiro } = usar(ItemEnum.PISTOLA, H.PISTOLEIRO);
        const { resistenciaIgnorada } = usar(ItemEnum.PISTOLA, H.GOLPE_ESMAGADOR);
        expect([valorTeste[0].valor, bruta[0].fixo, pistoleiro[0].fixo,
            resistenciaIgnorada[0].valor]).toEqual([0, 0, 0, 0]);
        expect(escrever(ItemEnum.PISTOLA, { intelectoPontoFraco: -3 })).toBe("1D6");
    });

    it("no soco, o Peso do Corpo dobra o Corpo, e a Fúria soma o dado dele", () => {
        const { parcelasDano } = efeitos(null, {
            maestria: MaestriaEnum.PESO_DO_CORPO,
            usadas: [{ habilidade: H.MUSCULATURA_DE_IMPACTO, pontos: 2 }],
        });
        expect(escreverFormula(calcularDanoSoco({ atributos, parcelasDano }).formula)).toBe("4D8");
    });
});
