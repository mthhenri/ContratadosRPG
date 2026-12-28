import { dividirParaBaixo } from "../comum";
import { SituacaoNovoAgenteEnum } from "../enums";
import type {
    BonusMonetarioCalcularDto, DegrauHerancaDto, PrestigioNovoAgenteCalcularDto,
} from "./carreira.dtos";
import { obterOrdemPatente } from "./patentes";
import { obterPatentePorPrestigio, PATENTES } from "./patentes.dados";

const DINHEIRO_INICIAL = { base: 1000, porPonto: 250 } as const;
/** Dados do dinheiro inicial. */
export const DADOS_DINHEIRO_INICIAL = { quantidade: 4, faces: 4 } as const;
const BONUS_POR_PRESTIGIO = 500;
/** Um Experimento começa com isto quando a média do esquadrão é 0 ou negativa. */
const PRESTIGIO_EXPERIMENTO_SEM_MEDIA = -1;

/** A cada quantos pontos da média o novo agente perde 1 de Prestígio. */
const REDUCAO: Readonly<Record<SituacaoNovoAgenteEnum, {
    readonly convencional: number;
    readonly experimento: number;
}>> = {
    [SituacaoNovoAgenteEnum.MORTE_OU_INICIO]: { convencional: 7, experimento: 5 },
    [SituacaoNovoAgenteEnum.APOSENTADORIA]: { convencional: 10, experimento: 5 },
    [SituacaoNovoAgenteEnum.CONTENCAO]: { convencional: 5, experimento: 3 },
};

function calcularMediaExata(valores: readonly number[]): number {
    if (valores.length === 0) return 0;
    return valores.reduce((total, valor) => total + valor, 0) / valores.length;
}

/**
 * Nível do novo agente: a média do esquadrão, arredondada ao inteiro mais próximo (0,5 sobe),
 * menos 1. Nunca abaixo de 0.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Iniciando um Novo Agente".
 */
export function calcularNivelNovoAgente(niveis: readonly number[]): number {
    return Math.max(0, Math.floor(calcularMediaExata(niveis) + 0.5) - 1);
}

/**
 * Prestígio do novo agente: a média do esquadrão menos a redução da situação. Não cai abaixo da
 * patente da média; com Experimento, antes ou agora, pode cair uma patente.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Iniciando um Novo Agente" e "Experimentos".
 */
export function calcularPrestigioNovoAgente(dto: PrestigioNovoAgenteCalcularDto): number {
    const exata = calcularMediaExata(dto.prestigios);
    if (exata <= 0) return dto.ehExperimento ? PRESTIGIO_EXPERIMENTO_SEM_MEDIA : 0;
    const media = Math.floor(exata);
    const { convencional, experimento } = REDUCAO[dto.situacao];
    const reduzido = media
        - dividirParaBaixo(media, dto.ehExperimento ? experimento : convencional);
    const podeCair = dto.ehExperimento || dto.situacao === SituacaoNovoAgenteEnum.CONTENCAO;
    const ordem = obterOrdemPatente(obterPatentePorPrestigio(media).patente);
    return Math.max(PATENTES[Math.max(0, ordem - (podeCair ? 1 : 0))].prestigioMinimo, reduzido);
}

/**
 * Bônus de quem começa acima do Nível 0: Prestígio × 500 × o multiplicador da patente, que vai de 1
 * a 4,5.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Bônus Monetário".
 */
export function calcularBonusMonetario({ nivel, prestigio }: BonusMonetarioCalcularDto): number {
    if (nivel <= 0 || prestigio <= 0) return 0;
    const ordem = obterOrdemPatente(obterPatentePorPrestigio(prestigio).patente);
    return prestigio * BONUS_POR_PRESTIGIO * (2 + ordem) / 2;
}

/**
 * Dinheiro inicial: 1.000 + 4D4 × 250, com os dados já rolados.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Dinheiro e Equipamento Inicial".
 */
export function calcularDinheiroInicial(rolados: readonly number[]): number {
    const pontos = rolados.reduce((total, dado) => total + dado, 0);
    return DINHEIRO_INICIAL.base + pontos * DINHEIRO_INICIAL.porPonto;
}

/** Degraus da habilidade de um item de herança. Fonte: livro, "Herança". */
export const DEGRAUS_HERANCA: readonly DegrauHerancaDto[] = [
    { degrau: 1, nivelMinimo: 0, custoMaximo: 2 },
    { degrau: 2, nivelMinimo: 7, custoMaximo: 4 },
    { degrau: 3, nivelMinimo: 14, custoMaximo: 6 },
];

/** Degrau pelo Nível de quem carrega o item, e não pelo do antigo dono. */
export function obterDegrauHeranca(nivel: number): DegrauHerancaDto {
    return DEGRAUS_HERANCA.filter(({ nivelMinimo }) => nivel >= nivelMinimo).at(-1)
        ?? DEGRAUS_HERANCA[0];
}
