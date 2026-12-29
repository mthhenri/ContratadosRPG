import { ConferidorAtributos, PONTOS_LIVRES_CRIACAO } from "../atributos";
import { LeitorClasse, type Formacao } from "../classes";
import { ComecoAgenteEnum, PassoCriacaoEnum } from "../enums";
import { validarEquipamentoInicial } from "../equipamento";
import type { AgenteFichaDto as Ficha } from "../gravacao";
import {
    ConferidorMelhorias, HABILIDADES, LeitorHabilidades, type MelhoriaConferida,
} from "../habilidades";
import { conferirOrigem, conferirPersonalidade } from "../identidade";
import { conferirMaestria } from "../maestrias";
import { LeitorFicha, lerFormacao } from "../preparador";
import { CalculadorCriacao, type Criacao, type CriacaoCalculada } from "./calculador-criacao";

// Algo que falta ou que não fecha num passo. Nenhuma impede de criar a ficha.
export interface PendenciaCriacao {
    readonly passo: PassoCriacaoEnum;
    readonly texto: string;
}

// O que uma ficha já criada ainda não tem.
export interface FaltasFicha {
    // Quantas ainda entram pelos Níveis.
    readonly habilidades: number;

    // Só nos Experimentos.
    readonly peculiaridade: boolean;

    readonly personalidade: boolean;
    readonly origem: boolean;
}

// Confere uma ficha que ainda está sendo criada, passo a passo, com o que o jogador decidiu. Uma
// ficha pronta, que não guarda essas decisões, é conferida pelo `PreparadorFicha`.
//
// Livro: "Atributos", "Classes e Arquétipos" e "Dinheiro e Equipamento Inicial".
export class ConferidorCriacao {
    private readonly calculador: CalculadorCriacao;
    private readonly calculada: CriacaoCalculada;

    private readonly leitor: LeitorFicha;
    private readonly formacao: Formacao;

    constructor(private readonly ficha: Ficha, private readonly criacao: Criacao) {
        this.calculador = new CalculadorCriacao(criacao);
        this.calculada = this.calculador.calcular();

        this.leitor = new LeitorFicha(ficha);
        this.formacao = this.leitor.obterFormacao();
    }

    /** O que falta ou não fecha, na ordem dos passos. */
    listarPendencias(): readonly PendenciaCriacao[] {
        const { AGENTE, ATRIBUTOS, COMECO, EQUIPAMENTO, HABILIDADES, ORIGEM } = PassoCriacaoEnum;

        return [
            ...apontar(COMECO, this.conferirComeco()),
            ...apontar(AGENTE, this.conferirAgente()),
            ...apontar(ATRIBUTOS, this.conferirAtributos()),
            ...apontar(HABILIDADES, [
                ...this.conferirHabilidades(), ...this.conferirPersonalidade(),
            ]),
            ...apontar(ORIGEM, this.conferirOrigem()),
            ...apontar(EQUIPAMENTO, this.conferirEquipamento()),
        ];
    }

    private conferirComeco(): readonly string[] {
        const { comeco, esquadrao } = this.criacao;

        const semColegas = comeco === ComecoAgenteEnum.ESQUADRAO && esquadrao.length === 0;

        return semColegas ? ["Falta dizer o Nível e o Prestígio dos colegas."] : [];
    }

    private conferirAgente(): readonly string[] {
        const semNome = this.ficha.nome.trim() === "";

        return [...(semNome ? ["Falta o nome."] : []), ...this.conferirPontosBonus()];
    }

    private conferirPontosBonus(): readonly string[] {
        const { bonus } = this.calculada;
        const classe = new LeitorClasse(lerFormacao(this.criacao.formacao));

        if (bonus.length < classe.listarPontosBonus().length) {
            return ["Falta escolher o atributo bônus."];
        }

        return classe.conferirPontosBonus(bonus, this.calculador.montarAtributosSemBonus());
    }

    private conferirAtributos(): readonly string[] {
        const { atributos, maestria } = this.ficha.escolhas;
        const { atributosCriacao, bonus, nivel, pontosLivres } = this.calculada;

        const temMaestria = maestria !== null;

        const naCriacao = new ConferidorAtributos(atributosCriacao).conferirCriacao({
            classe: bonus.length, herdados: pontosLivres.total - PONTOS_LIVRES_CRIACAO,
        });

        // No Nível 0 e sem Maestria, não há ponto depois da criação.
        const nosNiveis = nivel > 0 || temMaestria
            ? new ConferidorAtributos(atributos)
                .conferirNiveis({ criacao: atributosCriacao, nivel, temMaestria })
            : [];

        return [
            ...naCriacao, ...nosNiveis, ...(maestria ? conferirMaestria(maestria, atributos) : []),
        ];
    }

    private conferirHabilidades(): readonly string[] {
        const { habilidades, nivel: nivelAgente } = this.ficha.escolhas;
        const niveis = criarMelhorias(this.ficha).listarNiveis();

        const falta = descreverNiveis(niveis, "FALTA");
        const sobra = descreverNiveis(niveis, "SOBRA");

        const problemas: string[] = [];

        if (falta) problemas.push(`Falta escolher habilidade ${falta}.`);
        if (sobra) problemas.push(`Há habilidade que não cabe ${sobra}.`);

        if (habilidades.some(({ nivel = 0 }) => nivel > nivelAgente)) {
            problemas.push(`Há habilidade de um Nível acima do ${nivelAgente}.`);
        }

        const deFora = this.listarHabilidadesFora();

        if (deFora.length > 0) problemas.push(`De outra formação: ${deFora.join(", ")}.`);
        if (this.leitor.faltaPeculiaridade()) problemas.push("Falta a Peculiaridade.");

        return problemas;
    }

    /** O nome das que este agente nunca pode ter. */
    private listarHabilidadesFora(): readonly string[] {
        const leitor = new LeitorHabilidades(this.formacao);

        return this.ficha.escolhas.habilidades.flatMap(({ habilidade }) =>
            (habilidade && !leitor.obterCamada(habilidade) ? [HABILIDADES[habilidade].nome] : []));
    }

    /** Fica no passo das habilidades, que é onde o jogador a escreve. */
    private conferirPersonalidade(): readonly string[] {
        const { personalidade } = this.ficha.escolhas;

        if (!personalidade) return ["Falta a Personalidade."];

        const fortificacoes = criarMelhorias(this.ficha).contarFortificacoes();

        return conferirPersonalidade(personalidade, fortificacoes)
            .map((aviso) => `Personalidade: ${aviso}`);
    }

    private conferirOrigem(): readonly string[] {
        const { escolhas: { origem }, estado: { amaldicoado } } = this.ficha;

        if (!origem) return ["Falta a Origem."];

        const ehExperimento = new LeitorClasse(this.formacao).ehExperimento();

        return conferirOrigem({ ...origem, amaldicoado, ehExperimento });
    }

    private conferirEquipamento(): readonly string[] {
        const { dinheiro } = this.ficha.estado;

        // A modificação de um item inicial é paga com o dinheiro do agente, e não com esta verba.
        const iniciais = this.leitor.listarItensLivro()
            .filter(({ inicial }) => inicial)
            .map((item) => ({ ...item, modificacoes: {} }));

        return [
            ...(this.criacao.dadosDinheiro === null ? ["Falta rolar o Dinheiro Inicial."] : []),
            ...(iniciais.length === 0
                ? ["Falta escolher o equipamento inicial."] : validarEquipamentoInicial(iniciais)),
            ...(dinheiro < 0 ? [`As compras passam do dinheiro em D$ ${-dinheiro}.`] : []),
        ];
    }
}

/** O que falta escolher numa ficha pronta, como a trazida da 4.1.4. Avisa e não proíbe. */
export function listarFaltas(ficha: Ficha): FaltasFicha {
    const { origem, personalidade } = ficha.escolhas;
    const niveis = criarMelhorias(ficha).listarNiveis();

    return {
        habilidades: niveis.reduce((soma, { faltam }) => soma + faltam, 0),
        peculiaridade: new LeitorFicha(ficha).faltaPeculiaridade(),
        personalidade: personalidade === null,
        origem: origem === null,
    };
}

function criarMelhorias(ficha: Ficha): ConferidorMelhorias {
    const leitor = new LeitorFicha(ficha);

    return new ConferidorMelhorias({
        ...leitor.obterFormacao(),
        nivel: ficha.escolhas.nivel,
        escolhas: leitor.listarEscolhasNivel(),
    });
}

/** "no Nível 3" ou "nos Níveis 1, 2 e 5". Vazio quando não há nenhum. */
function descreverNiveis(
    melhorias: readonly MelhoriaConferida[], procurada: MelhoriaConferida["situacao"],
): string {
    const niveis = melhorias
        .filter(({ situacao }) => situacao === procurada)
        .map(({ nivel }) => nivel);

    if (niveis.length === 0) return "";
    if (niveis.length === 1) return `no Nível ${niveis[0]}`;

    return `nos Níveis ${niveis.slice(0, -1).join(", ")} e ${niveis.at(-1)}`;
}

function apontar(
    passo: PassoCriacaoEnum, textos: readonly string[],
): readonly PendenciaCriacao[] {
    return textos.map((texto) => ({ passo, texto }));
}
