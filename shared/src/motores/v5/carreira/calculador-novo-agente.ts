import { dividirParaBaixo } from "../comum";
import { SituacaoNovoAgenteEnum } from "../enums";
import {
    BONUS_POR_PRESTIGIO, DEGRAUS_HERANCA, DINHEIRO_BASE, DINHEIRO_POR_PONTO,
    PRESTIGIO_EXPERIMENTO_SEM_MEDIA, REDUCAO_PRESTIGIO, type DegrauHeranca,
} from "./novo-agente.dados";
import { obterOrdemPatente, obterPatentePorPrestigio } from "./patentes";
import { PATENTES } from "./patentes.dados";

// Os membros ativos, sem quem está saindo. Se todos morreram, são os de antes das mortes.
export interface Esquadrao {
    readonly niveis: readonly number[];
    readonly prestigios: readonly number[];
}

// Calcula com que Nível e Prestígio um novo agente entra no esquadrão.
//
// Livro: "Iniciando um Novo Agente".
export class CalculadorNovoAgente {
    constructor(private readonly esquadrao: Esquadrao) {}

    /** Nível inicial = média do esquadrão (0,5 sobe) − 1, no mínimo 0. */
    calcularNivel(): number {
        const media = Math.floor(calcularMedia(this.esquadrao.niveis) + 0.5);

        return Math.max(0, media - 1);
    }

    /**
     * Prestígio inicial = média do esquadrão − média ÷ a redução da situação. Não cai abaixo do
     * mínimo da patente da média. Um Experimento, ou o sucessor de um, pode cair mais uma patente.
     */
    calcularPrestigio(situacao: SituacaoNovoAgenteEnum, ehExperimento = false): number {
        const exata = calcularMedia(this.esquadrao.prestigios);

        if (exata <= 0) return ehExperimento ? PRESTIGIO_EXPERIMENTO_SEM_MEDIA : 0;

        const media = Math.floor(exata);
        const { convencional, experimento } = REDUCAO_PRESTIGIO[situacao];
        const reducao = ehExperimento ? experimento : convencional;
        const reduzido = media - dividirParaBaixo(media, reducao);

        const podeCair = ehExperimento || situacao === SituacaoNovoAgenteEnum.CONTENCAO;
        const ordem = obterOrdemPatente(obterPatentePorPrestigio(media).patente);
        const maisBaixa = Math.max(0, ordem - (podeCair ? 1 : 0));

        return Math.max(PATENTES[maisBaixa].prestigioMinimo, reduzido);
    }
}

/** Dinheiro inicial = 1.000 + 4D4 × 250, com os dados já rolados. */
export function calcularDinheiroInicial(rolados: readonly number[]): number {
    const pontos = rolados.reduce((total, dado) => total + dado, 0);

    return DINHEIRO_BASE + pontos * DINHEIRO_POR_PONTO;
}

/**
 * Bônus de quem começa acima do Nível 0 = Prestígio × 500 × multiplicador da patente. O
 * multiplicador é 1 no Agente e sobe 0,5 a cada patente.
 */
export function calcularBonusInicial(nivel: number, prestigio: number): number {
    if (nivel <= 0 || prestigio <= 0) return 0;

    const ordem = obterOrdemPatente(obterPatentePorPrestigio(prestigio).patente);
    const multiplicador = 1 + ordem / 2;

    return prestigio * BONUS_POR_PRESTIGIO * multiplicador;
}

/** O degrau segue o Nível de quem carrega o item, e não o do antigo dono. */
export function obterDegrauHeranca(nivel: number): DegrauHeranca {
    const alcancados = DEGRAUS_HERANCA.filter(({ nivelMinimo }) => nivel >= nivelMinimo);

    return alcancados.at(-1) ?? DEGRAUS_HERANCA[0];
}

function calcularMedia(valores: readonly number[]): number {
    if (valores.length === 0) return 0;

    return valores.reduce((total, valor) => total + valor, 0) / valores.length;
}
