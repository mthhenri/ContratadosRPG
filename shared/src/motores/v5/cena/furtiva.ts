import { dividirParaBaixo } from "../comum";
import { ManobraFurtivaEnum, ModoFurtivoEnum, TipoAcaoEnum } from "../enums";
import type {
    AgenteEsconderDto, DadosEsconderCalcularDto, FurtividadeMinimaCalcularDto,
    PerdaFurtividadeCalcularDto, RuidoCalcularDto,
} from "./cena.dtos";

const FURTIVIDADE_MAXIMA = 100;
const MINIMO_DO_ESCONDERIJO = 50;
const RUIDO_POR_DADO = 3;
const PASSAGEM_MAXIMA = 10;
const FALHA_QUE_NAO_SOA = 5;
/** Quantas vezes cada agente pode Observar na cena. */
export const OBSERVAR_POR_CENA = 2;

/** O menor valor em que a Furtividade começa. Fonte: livro, "Furtividade" e "Esconderijo". */
export function calcularFurtividadeMinima(dto: FurtividadeMinimaCalcularDto): number {
    const minimo = dto.destreza * 5 + 10;
    return Math.min(FURTIVIDADE_MAXIMA, dto.esconderijo
        ? Math.max(MINIMO_DO_ESCONDERIJO, minimo) : minimo);
}

/** O 1D100 do começo da cena, sem ficar abaixo do mínimo. */
export function calcularFurtividadeInicial(
    dto: FurtividadeMinimaCalcularDto & { readonly rolado: number },
): number {
    return Math.max(dto.rolado, calcularFurtividadeMinima(dto));
}

/** Quantos D10 o agente tem para se esconder na cena. */
export function calcularReservaFurtividade(destreza: number): number {
    return Math.max(0, destreza);
}

/** O que Esconder-se gasta: a ação padrão, ou a de movimento com o Gatuno. */
export function obterAcaoEsconder(gatuno = false): TipoAcaoEnum {
    return gatuno ? TipoAcaoEnum.MOVIMENTO : TipoAcaoEnum.PADRAO;
}

/** Quantos D10 rolar ao Esconder-se. A Sombra Extra só entra com a reserva vazia. */
export function calcularDadosEsconder(dto: DadosEsconderCalcularDto): number {
    if (dto.reserva <= 0) return dto.sombraExtra ? 1 : 0;
    return Math.min(dto.reserva, dto.camuflagemRapida ? 2 : 1);
}

/** Soma os D10 à Furtividade e os tira da reserva. */
export function esconderAgente(
    { furtividade, reserva, rolados }: AgenteEsconderDto,
): { readonly furtividade: number; readonly reserva: number } {
    const soma = rolados.reduce((total, rolado) => total + rolado, furtividade);
    return {
        furtividade: Math.min(FURTIVIDADE_MAXIMA, soma),
        reserva: Math.max(0, reserva - rolados.length),
    };
}

/** Dados que cada modo soma ao teste. Fonte: livro, "Agir em Silêncio". */
export const DADOS_DO_MODO: Readonly<Record<ModoFurtivoEnum, number>> = {
    [ModoFurtivoEnum.CAUTELOSO]: -1,
    [ModoFurtivoEnum.NORMAL]: 0,
    [ModoFurtivoEnum.DESCUIDADO]: 1,
};

/** O Ruído de uma ação com teste. Fonte: livro, "Agir em Silêncio" e "Passos Furtivos". */
export function calcularRuido(dto: RuidoCalcularDto): number {
    if (dto.modo === ModoFurtivoEnum.DESCUIDADO) return 2;
    const falta = dto.dt - dto.resultado;
    if (dto.modo === ModoFurtivoEnum.CAUTELOSO || falta <= 0) return 0;
    return dto.passosFurtivos && falta <= FALHA_QUE_NAO_SOA ? 0 : 1;
}

/**
 * Quantos D100 a ameaça rola no fim da rodada, e o Ruído que passa para a próxima.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "A Busca".
 */
export function calcularBusca(
    ruido: number,
): { readonly dados: number; readonly sobra: number } {
    return { dados: 1 + dividirParaBaixo(ruido, RUIDO_POR_DADO), sobra: ruido % RUIDO_POR_DADO };
}

/** Cada D100 acima da Furtividade é um acerto. */
export function contarAcertosBusca(rolados: readonly number[], furtividade: number): number {
    return rolados.filter((rolado) => furtividade < rolado).length;
}

/**
 * Quanto a Furtividade cai. Observar corta a perda por acerto pela metade, para cima; Prender o
 * Fôlego corta a de um acerto, para baixo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "A Busca" e "Manobras de Furtividade".
 */
export function calcularPerdaFurtividade(dto: PerdaFurtividadeCalcularDto): number {
    const perda = dto.observada ? Math.ceil(dto.perdaPorAcerto / 2) : dto.perdaPorAcerto;
    const comFolego = Math.min(dto.acertos, dto.comFolego ?? 0);
    return (dto.acertos - comFolego) * perda + comFolego * dividirParaBaixo(perda, 2);
}

/** A Furtividade depois da perda, e se o agente foi encontrado. */
export function perderFurtividade(
    furtividade: number, perda: number,
): { readonly furtividade: number; readonly encontrado: boolean } {
    const restante = Math.max(0, furtividade - perda);
    return { furtividade: restante, encontrado: restante === 0 };
}

export interface ManobraFurtivaDto {
    readonly nome: string;
    readonly custo: number;
    readonly acao: TipoAcaoEnum | null;
    /** Ruído que ela tira da rodada. */
    readonly tiraRuido?: number;
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Manobras de Furtividade". */
export const MANOBRAS_FURTIVAS: Readonly<Record<ManobraFurtivaEnum, ManobraFurtivaDto>> = {
    /** Gasta a ação do próprio Esconder-se. */
    [ManobraFurtivaEnum.SOMBRA_EXTRA]: { nome: "Sombra Extra", custo: 2, acao: null },
    [ManobraFurtivaEnum.PRENDER_O_FOLEGO]: {
        nome: "Prender o Fôlego", custo: 3, acao: TipoAcaoEnum.REACAO,
    },
    [ManobraFurtivaEnum.PUXAR_PARA_A_SOMBRA]: {
        nome: "Puxar para a Sombra", custo: 3, acao: TipoAcaoEnum.PADRAO,
    },
    [ManobraFurtivaEnum.OBSERVAR]: { nome: "Observar", custo: 2, acao: TipoAcaoEnum.MOVIMENTO },
    [ManobraFurtivaEnum.DISTRAIR]: {
        nome: "Distrair", custo: 2, acao: TipoAcaoEnum.PADRAO, tiraRuido: 2,
    },
    [ManobraFurtivaEnum.ISCA]: {
        nome: "Isca", custo: 0, acao: TipoAcaoEnum.PADRAO, tiraRuido: 3,
    },
};

/** O Ruído da rodada depois das manobras que o tiram. */
export function reduzirRuido(ruido: number, manobras: readonly ManobraFurtivaEnum[]): number {
    return Math.max(0, manobras.reduce(
        (total, manobra) => total - (MANOBRAS_FURTIVAS[manobra].tiraRuido ?? 0), ruido,
    ));
}

/** Acertos que a manobra custa: a Isca, sempre; o Distrair, quando o teste falha. */
export function contarAcertosManobra(manobra: ManobraFurtivaEnum, passou = false): number {
    if (manobra === ManobraFurtivaEnum.ISCA) return 1;
    return manobra === ManobraFurtivaEnum.DISTRAIR && !passou ? 1 : 0;
}

/** Puxar para a Sombra: até 10, sem passar do que se tem nem dos 100 de quem recebe. */
export function passarFurtividade(
    dto: { readonly de: number; readonly para: number; readonly pontos: number },
): { readonly de: number; readonly para: number } {
    const pontos = Math.max(0, Math.min(
        dto.pontos, PASSAGEM_MAXIMA, dto.de, FURTIVIDADE_MAXIMA - dto.para,
    ));
    return { de: dto.de - pontos, para: dto.para + pontos };
}

/** Se o grupo já somou os sucessos de Observar: um para cada agente na cena. */
export function conseguiuObservar(sucessos: number, agentes: number): boolean {
    return sucessos >= agentes;
}
