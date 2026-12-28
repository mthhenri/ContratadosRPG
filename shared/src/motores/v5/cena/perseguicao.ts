import { ManobraPerseguicaoEnum, RitmoPerseguicaoEnum } from "../enums";
import type {
    CasasCalcularDto, PerseguidorAvancarDto, TrilhaAndarDto,
} from "./cena.dtos";

const DISTANCIA_PARA_ESCONDER = 2;
/** O que o Salto Bestial anda sem teste. */
export const CASAS_DO_SALTO = 2;

export interface RitmoDto {
    readonly nome: string;
    readonly dados: number;
    readonly sucesso: number;
    readonly falha: number;
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Ritmo". */
export const RITMOS: Readonly<Record<RitmoPerseguicaoEnum, RitmoDto>> = {
    [RitmoPerseguicaoEnum.NORMAL]: { nome: "Normal", dados: 0, sucesso: 2, falha: 1 },
    [RitmoPerseguicaoEnum.DESESPERADO]: { nome: "Desesperado", dados: 1, sucesso: 3, falha: 0 },
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Manobras de Perseguição". */
export const MANOBRAS_PERSEGUICAO: Readonly<Record<ManobraPerseguicaoEnum, {
    readonly nome: string; readonly custo: number;
}>> = {
    [ManobraPerseguicaoEnum.SEGUNDO_FOLEGO]: { nome: "Segundo Fôlego", custo: 2 },
    [ManobraPerseguicaoEnum.ATALHO]: { nome: "Atalho", custo: 3 },
    [ManobraPerseguicaoEnum.EMPURRAO]: { nome: "Empurrão", custo: 2 },
};

/**
 * Quantas casas o agente pode andar na vez dele. Diante do Medo, quem falha não anda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Ritmo" e "Manobras de Perseguição".
 */
export function calcularCasas(dto: CasasCalcularDto): number {
    const { falha, sucesso } = RITMOS[dto.ritmo];
    const extras = dto.extras ?? 0;
    if (dto.passou) return sucesso + (dto.critico ? 1 : 0) + extras;
    if (dto.dianteDoMedo) return 0;
    const segurou = dto.segundoFolego && dto.ritmo === RitmoPerseguicaoEnum.DESESPERADO;
    return (segurou ? 1 : falha) + extras;
}

/**
 * Onde o agente para. Ninguém passa direto por uma casa de Medo: ele fica na anterior, a menos que
 * tenha vencido o Medo da próxima. Passar da última casa é escapar.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Ritmo" e "Alcançado e Saída".
 */
export function andarNaTrilha(
    { casas, casasDeMedo = [], posicao, ultimaCasa, venceuMedo }: TrilhaAndarDto,
): { readonly posicao: number; readonly escapou: boolean } {
    const destino = Math.min(ultimaCasa + 1, posicao + casas);
    const primeiraQueBarra = posicao + (venceuMedo ? 2 : 1);
    const barreira = Math.min(...casasDeMedo.filter((casa) => casa >= primeiraQueBarra));
    const parada = Math.min(destino, barreira - 1);
    return { posicao: parada, escapou: parada > ultimaCasa };
}

/**
 * O fim da rodada de quem persegue: anda até o passo dele e para na casa do primeiro que alcançar.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Quem Persegue" e "Outras Ações".
 */
export function avancarPerseguidor(
    dto: PerseguidorAvancarDto,
): { readonly posicao: number; readonly alcancou: boolean } {
    const limite = dto.posicao + Math.max(0, dto.passo - (dto.atrapalharam ?? 0));
    const alcancados = dto.agentes.filter((casa) => casa >= dto.posicao && casa <= limite);
    return alcancados.length > 0
        ? { posicao: Math.min(...alcancados), alcancou: true }
        : { posicao: limite, alcancou: false };
}

/** A presa numa Caça: anda o passo dela no começo da rodada e escapa ao passar da última casa. */
export function andarPresa(
    dto: {
        readonly posicao: number; readonly passo: number; readonly ultimaCasa: number;
        readonly atrapalharam?: number;
    },
): { readonly posicao: number; readonly escapou: boolean } {
    const posicao = dto.posicao + Math.max(0, dto.passo - (dto.atrapalharam ?? 0));
    return { posicao, escapou: posicao > dto.ultimaCasa };
}

/** Se quem está num esconderijo pode sumir: quem persegue tem de estar a 2 casas ou mais. */
export function podeSeEsconder(
    dto: {
        readonly posicao: number; readonly perseguidor: number;
        /** Chegou nesta mesma vez: só o Gatuno se esconde. */
        readonly acabouDeChegar?: boolean; readonly gatuno?: boolean;
    },
): boolean {
    return dto.posicao - dto.perseguidor >= DISTANCIA_PARA_ESCONDER
        && (!dto.acabouDeChegar || Boolean(dto.gatuno));
}
