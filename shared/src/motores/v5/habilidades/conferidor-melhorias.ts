import { NIVEIS_AGENTE } from "../atributos";
import type { Formacao } from "../classes";
import { MelhoriaNivelEnum, type HabilidadeEnum } from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import { LeitorHabilidades } from "./leitor-habilidades";
import {
    CAMADAS, COMPOSICOES, type CamadaHabilidade, type Composicao,
} from "./melhorias.dados";

// O que foi escolhido com a melhoria de um Nível.
export interface EscolhaNivel {
    readonly nivel: number;

    // Vazia na Fortificação de Personalidade que não foi trocada.
    readonly habilidades: readonly HabilidadeEnum[];

    // Quantas habilidades inventadas na mesa entraram neste Nível.
    readonly personalizadas?: number;
}

// Tudo o que o agente já escolheu.
export interface EscolhasAgente extends Formacao {
    readonly nivel: number;
    readonly escolhas: readonly EscolhaNivel[];
}

// Como está a melhoria de um Nível.
export interface MelhoriaConferida {
    readonly nivel: number;
    readonly melhoria: MelhoriaNivelEnum;
    readonly situacao: "FECHADA" | "FALTA" | "SOBRA";

    // De onde ainda pode vir uma habilidade, com as trocas.
    readonly cabem: readonly CamadaHabilidade[];

    // O menor número de habilidades que ainda fecha o Nível.
    readonly faltam: number;
}

// Confere, Nível a Nível, se as habilidades escolhidas fecham com as melhorias do agente.
//
// Livro: "Níveis e Melhorias de Agente".
export class ConferidorMelhorias {
    private readonly leitor: LeitorHabilidades;

    constructor(private readonly agente: EscolhasAgente) {
        this.leitor = new LeitorHabilidades(agente);
    }

    /** Como está cada Nível, do 0 ao do agente. */
    listarNiveis(): readonly MelhoriaConferida[] {
        return this.listarMelhorias().map(({ nivel, melhoria }) =>
            this.conferirNivel(nivel, melhoria));
    }

    /** Fortificações de Personalidade = as dos Níveis 7 e 14 que o agente não trocou. */
    contarFortificacoes(): number {
        const trocou = (nivel: number): boolean =>
            this.listarEscolhas(nivel).some(({ habilidades, personalizadas = 0 }) =>
                habilidades.length + personalizadas > 0);

        return this.listarMelhorias().filter(({ nivel, melhoria }) =>
            melhoria === MelhoriaNivelEnum.FORTIFICACAO && !trocou(nivel)).length;
    }

    /**
     * Em que Nível uma habilidade nova entra: o primeiro a que ela falta sem troca ou, se não
     * houver, o primeiro que a aceita como troca. Vazio quando ela não cabe em nenhum.
     */
    escolherNivel(habilidade: HabilidadeEnum): number | null {
        const camada = this.leitor.obterCamada(habilidade);

        if (!camada) return null;

        // A Fortificação já nasce fechada: ela nunca é trocada sozinha.
        const abertos = this.listarNiveis().filter(({ situacao, cabem }) =>
            situacao === "FALTA" && cabem.includes(camada));

        const semTroca = abertos.find(({ melhoria }) => COMPOSICOES[melhoria][0][camada] > 0);
        const escolhido = semTroca ?? abertos.at(0);

        return escolhido?.nivel ?? null;
    }

    /** O que não fecha nas escolhas, em texto. Vazio quando está tudo certo. */
    listarProblemas(): readonly string[] {
        const { nivel: nivelAgente, escolhas } = this.agente;
        const problemas: string[] = [];

        for (const { nivel, situacao } of this.listarNiveis()) {
            const proibidas = this.listarEscolhidas(nivel)
                .filter((habilidade) => !this.leitor.obterCamada(habilidade));

            for (const habilidade of proibidas) {
                problemas.push(`O agente não pode ter ${HABILIDADES[habilidade].nome}.`);
            }

            if (situacao !== "FECHADA") {
                problemas.push(`As habilidades do Nível ${nivel} não fecham com a melhoria.`);
            }
        }

        if (escolhas.some(({ nivel }) => nivel > nivelAgente)) {
            problemas.push(`Há habilidade de um Nível acima do ${nivelAgente}.`);
        }

        const todas = escolhas.flatMap(({ habilidades }) => habilidades);
        const repetidas = todas.filter((item, indice) => todas.indexOf(item) !== indice);

        for (const repetida of new Set(repetidas)) {
            problemas.push(`${HABILIDADES[repetida].nome} foi escolhida mais de uma vez.`);
        }

        return problemas;
    }

    /** Compara o que foi escolhido num Nível com cada opção da melhoria dele. */
    private conferirNivel(nivel: number, melhoria: MelhoriaNivelEnum): MelhoriaConferida {
        const contagem = this.contarCamadas(nivel);

        // As opções que ainda dão certo: nenhuma camada passou do que elas pedem.
        const possiveis = COMPOSICOES[melhoria].filter((opcao) =>
            CAMADAS.every((camada) => contagem[camada] <= opcao[camada]));

        const completa = possiveis.some((opcao) =>
            CAMADAS.every((camada) => contagem[camada] === opcao[camada]));

        // A inventada na mesa fecha o Nível em que entrou: quem decide o que ela vale é o Mestre.
        const personalizada = this.listarEscolhas(nivel)
            .some(({ personalizadas }) => personalizadas);

        const cabem = CAMADAS.filter((camada) =>
            possiveis.some((opcao) => opcao[camada] > contagem[camada]));

        if (completa || personalizada) {
            return { nivel, melhoria, situacao: "FECHADA", cabem, faltam: 0 };
        }

        if (possiveis.length === 0) {
            return { nivel, melhoria, situacao: "SOBRA", cabem, faltam: 0 };
        }

        const menor = Math.min(...possiveis.map(somarCamadas));

        return {
            nivel, melhoria, situacao: "FALTA", cabem, faltam: menor - somarCamadas(contagem),
        };
    }

    /** Quantas habilidades de cada camada foram escolhidas num Nível. */
    private contarCamadas(nivel: number): Composicao {
        const camadas = this.listarEscolhidas(nivel)
            .map((habilidade) => this.leitor.obterCamada(habilidade));

        const contar = (camada: CamadaHabilidade): number =>
            camadas.filter((item) => item === camada).length;

        return { PROPRIA: contar("PROPRIA"), GERAL: contar("GERAL"), OUTRA: contar("OUTRA") };
    }

    /** A melhoria de cada Nível, do 0 ao do agente. */
    private listarMelhorias(): typeof NIVEIS_AGENTE {
        return NIVEIS_AGENTE.slice(0, this.agente.nivel + 1);
    }

    private listarEscolhas(nivel: number): readonly EscolhaNivel[] {
        return this.agente.escolhas.filter((escolha) => escolha.nivel === nivel);
    }

    private listarEscolhidas(nivel: number): readonly HabilidadeEnum[] {
        return this.listarEscolhas(nivel).flatMap(({ habilidades }) => habilidades);
    }
}

/** Total de habilidades = soma das camadas. */
function somarCamadas(composicao: Composicao): number {
    return CAMADAS.reduce((total, camada) => total + composicao[camada], 0);
}
