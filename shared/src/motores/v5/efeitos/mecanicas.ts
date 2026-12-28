import { dividirParaBaixo } from "../comum";
import { AlcanceEnum } from "../enums";
import type {
    CorridaAvaliadaDto, CorridaAvaliarDto, CorridaCalculadaDto, CorridaCalcularDto,
    DadosAlcanceCalcularDto,
} from "./efeitos.dtos";

const DT_CORRIDA = 15;
const DT_POR_CORRIDA_EXTRA = 5;
const FALHA_GRAVE_CORRIDA = 10;
const TURNOS_CANSADO = 2;

/** Fonte: docs/core/sistema-v5.0.0.md — "Corrida". */
export function calcularCorrida({ nivel, vigor, feitas }: CorridaCalcularDto): CorridaCalculadaDto {
    const livres = Math.max(1, dividirParaBaixo(vigor, 2));
    const extras = Math.max(0, feitas + 1 - livres);
    return {
        dt: DT_CORRIDA + dividirParaBaixo(nivel, 2) + DT_POR_CORRIDA_EXTRA * extras,
        livres,
    };
}

/** Quanto o agente corre com o resultado que tirou. */
export function avaliarCorrida(
    { critico, deslocamento, dt, total }: CorridaAvaliarDto,
): CorridaAvaliadaDto {
    /** Em metades do deslocamento: 3,5×, 3×, 2× e 1,5×. */
    const correr = (metades: number, turnosCansado = 0): CorridaAvaliadaDto =>
        ({ metros: dividirParaBaixo(deslocamento * metades, 2), turnosCansado });
    if (total >= dt) return correr(critico ? 7 : 6);
    return dt - total >= FALHA_GRAVE_CORRIDA ? correr(3, TURNOS_CANSADO) : correr(4);
}

export const MAXIMO_AJUDANTES = 2;

/**
 * O que os ajudantes somam no teste: +1 a cada 5 no dado de cada um, sem o Nível nem bônus.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Ajudar um Aliado".
 */
export function calcularBonusAjuda(dados: readonly number[]): number {
    return dados.slice(0, MAXIMO_AJUDANTES)
        .reduce((total, dado) => total + dividirParaBaixo(dado, 5), 0);
}

/** À distância e sem mira, contra quem está em corpo a corpo com um aliado. */
export const DADOS_SEM_MIRA = -1;

/**
 * No erro sem mira, o 1D4 diz quem é acertado: par, um aliado; ímpar, o alvo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Mirar".
 */
export function acertaAliadoSemMira(d4: number): boolean {
    return d4 % 2 === 0;
}

const ALCANCES: readonly AlcanceEnum[] = Object.values(AlcanceEnum);

/**
 * Dados que a distância tira do ataque: nenhum até o alcance da arma, −1 um nível além, e `null`
 * quando ela não chega. Corpo a corpo não passa do próprio alcance.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Alcance da Arma" e "Maestrias" (Olho Fixo).
 */
export function calcularDadosAlcance(
    { alcance, distancia, olhoFixo }: DadosAlcanceCalcularDto,
): 0 | -1 | null {
    const niveis = ALCANCES.indexOf(distancia) - ALCANCES.indexOf(alcance);
    if (niveis <= 0) return 0;
    if (niveis > 1 || alcance === AlcanceEnum.CORPO_A_CORPO) return null;
    return olhoFixo ? 0 : -1;
}

/** Até quantos metros vai cada faixa. */
const METROS_ALCANCE: readonly (readonly [AlcanceEnum, number])[] = [
    [AlcanceEnum.CORPO_A_CORPO, 1], [AlcanceEnum.CURTO, 10], [AlcanceEnum.MEDIO, 20],
    [AlcanceEnum.LONGO, 30], [AlcanceEnum.LONGINQUO, 50],
];

/**
 * A faixa de uma distância, para um agente; `null` além de 50 m.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Tipos de Alcance".
 */
export function obterFaixaDistancia(metros: number): AlcanceEnum | null {
    return METROS_ALCANCE.find(([, maximo]) => metros <= maximo)?.[0] ?? null;
}

/** Metros de um caminho no mapa: cada passo na diagonal conta 2. */
export function calcularMetrosMapa(retos: number, diagonais: number): number {
    return retos + 2 * diagonais;
}

/**
 * Voltar ao furtivo depois de atacar ou de ser revelado: os dados que o agente perde e os que o
 * oponente ganha. A Sombra anula os primeiros, e a Silenciada, os segundos.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Voltar ao Furtivo".
 */
export function calcularDadosVoltarFurtivo(
    { silenciada, sombra }: { readonly silenciada?: boolean; readonly sombra?: boolean },
): { readonly agente: number; readonly oponente: number } {
    return { agente: sombra ? 0 : -2, oponente: silenciada ? 0 : 2 };
}

/** Quebrar um item na posse de alguém. Fonte: docs/core/sistema-v5.0.0.md — "Quebrar". */
export function calcularDefesaItem(defesaPortador: number): number {
    return defesaPortador + 5;
}

/** Estudar uma criatura: 15 + o Nível dela, que o Mestre não revela. */
export function calcularDtPoder(nivelCriatura: number): number {
    return 15 + nivelCriatura;
}
