import { AbordagemSocialEnum, NivelCooperacaoEnum } from "../enums";
import type {
    ConversaAvaliadaDto, ConversaAvaliarDto, ConversaPermitirDto,
} from "./cena.dtos";

const COOPERACAO_MAXIMA = 10;
const BOA_IMPRESSAO = 2;
/** Passar ou falhar por isto ou mais muda a Cooperação em 2. */
const FOLGA_GRANDE = 10;

/** Cooperação em que cada faixa começa. Fonte: livro, "Nível de Cooperação". */
export const COOPERACAO_MINIMA: Readonly<Record<NivelCooperacaoEnum, number>> = {
    [NivelCooperacaoEnum.HOSTIL]: 0,
    [NivelCooperacaoEnum.EVASIVO]: 1,
    [NivelCooperacaoEnum.DESCONFIADO]: 2,
    [NivelCooperacaoEnum.NEUTRO]: 4,
    [NivelCooperacaoEnum.COLABORATIVO]: 7,
    [NivelCooperacaoEnum.AMIGAVEL]: 10,
};

function limitarCooperacao(valor: number): number {
    return Math.min(COOPERACAO_MAXIMA, Math.max(0, valor));
}

/** A faixa de uma Cooperação de 0 a 10. */
export function obterNivelCooperacao(cooperacao: number): NivelCooperacaoEnum {
    return Object.values(NivelCooperacaoEnum)
        .filter((nivel) => COOPERACAO_MINIMA[nivel] <= cooperacao)
        .at(-1) ?? NivelCooperacaoEnum.HOSTIL;
}

/** A Cooperação inicial que o Mestre definiu, com a Maestria Boa Impressão. */
export function calcularCooperacaoInicial(inicial: number, boaImpressao = false): number {
    return limitarCooperacao(inicial + (boaImpressao ? BOA_IMPRESSAO : 0));
}

/**
 * Se o agente pode tentar. Com quem começou Hostil, cada um tenta uma vez; a Autoridade que falhou
 * não volta com a mesma pessoa.
 */
export function podeConversar(dto: ConversaPermitirDto): boolean {
    const { AUTORIDADE } = AbordagemSocialEnum;
    if (dto.abordagem === AUTORIDADE && dto.falharam?.includes(AUTORIDADE)) return false;
    return dto.cooperacao > 0 || Boolean(dto.comecouHostil && !dto.jaTentou);
}

function calcularVariacao(dto: ConversaAvaliarDto): number {
    const folga = dto.resultado - dto.dt;
    if (folga >= 0) return dto.critico || folga >= FOLGA_GRANDE ? 2 : 1;
    if (dto.falhaIgnorada) return 0;
    return folga <= -FOLGA_GRANDE && !dto.boaImpressao ? -2 : -1;
}

/**
 * Um teste de Social ao Interrogar: a Cooperação sobe ou desce, e a pessoa só responde no sucesso.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Interação Social" e "Maestrias" (Boa Impressão).
 */
export function avaliarConversa(dto: ConversaAvaliarDto): ConversaAvaliadaDto {
    const cooperacao = limitarCooperacao(dto.cooperacao + calcularVariacao(dto));
    return {
        cooperacao,
        nivel: obterNivelCooperacao(cooperacao),
        responde: dto.resultado >= dto.dt,
        encerrada: cooperacao === 0,
    };
}
