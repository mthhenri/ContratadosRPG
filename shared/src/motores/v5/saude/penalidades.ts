import type { BonusDto } from "../comum";
import { AtributoEnum, CondicaoEnum, NumeroAgenteEnum, PenalidadeEnergiaEnum } from "../enums";

const { FORCA, LUTA, MEDICINA, PONTARIA, SENTIDOS } = AtributoEnum;

/** Fonte: docs/core/sistema-v5.0.0.md — "Energia Negativa". */
export const PENALIDADES_ENERGIA: Readonly<Record<PenalidadeEnergiaEnum, {
    readonly nome: string; readonly efeito: string;
}>> = {
    [PenalidadeEnergiaEnum.CAIMBRA]: { nome: "Cãimbra", efeito: "−1 dado em Força e Luta." },
    [PenalidadeEnergiaEnum.FORA_DE_RITMO]: {
        nome: "Fora de Ritmo", efeito: "As habilidades custam +1 E.",
    },
    [PenalidadeEnergiaEnum.FRAGIL]: { nome: "Frágil", efeito: "Fica Frágil." },
    [PenalidadeEnergiaEnum.BRACOS_PESADOS]: {
        nome: "Braços Pesados", efeito: "−1 dado de dano nos ataques.",
    },
    [PenalidadeEnergiaEnum.GUARDA_BAIXA]: { nome: "Guarda Baixa", efeito: "Fica Exposto." },
    [PenalidadeEnergiaEnum.INSOLACAO]: {
        nome: "Insolação", efeito: "Perde a ação padrão do próximo turno.",
    },
    [PenalidadeEnergiaEnum.ENRIJECIDO]: {
        nome: "Enrijecido", efeito: "Fica Enrijecido: −2 m de deslocamento.",
    },
    [PenalidadeEnergiaEnum.MAOS_TREMENDO]: {
        nome: "Mãos Tremendo", efeito: "−1 dado em Luta, Pontaria e Medicina.",
    },
    [PenalidadeEnergiaEnum.OFEGANTE]: {
        nome: "Ofegante", efeito: "O limite de gasto cai 1, até o mínimo de 1.",
    },
    [PenalidadeEnergiaEnum.PRESSAO_BAIXA]: {
        nome: "Pressão Baixa", efeito: "Fica Inconsciente até o fim do próximo turno.",
    },
    [PenalidadeEnergiaEnum.VISAO_TURVA]: {
        nome: "Visão Turva", efeito: "−1 dado em Sentidos e Pontaria.",
    },
    [PenalidadeEnergiaEnum.ZONZO]: { nome: "Zonzo", efeito: "Fica Abalado." },
};

/** Atributos em que a penalidade tira 1 dado. */
const DADO_PERDIDO: Readonly<Partial<Record<PenalidadeEnergiaEnum, readonly AtributoEnum[]>>> = {
    [PenalidadeEnergiaEnum.CAIMBRA]: [FORCA, LUTA],
    [PenalidadeEnergiaEnum.MAOS_TREMENDO]: [LUTA, PONTARIA, MEDICINA],
    [PenalidadeEnergiaEnum.VISAO_TURVA]: [SENTIDOS, PONTARIA],
};

/**
 * Penalidades que são uma condição enquanto a faixa durar. A Pressão Baixa e a Insolação valem só
 * por um turno: quem está jogando marca a condição ou a ação perdida.
 */
const CONDICAO_DA_PENALIDADE: Readonly<Partial<Record<PenalidadeEnergiaEnum, CondicaoEnum>>> = {
    [PenalidadeEnergiaEnum.FRAGIL]: CondicaoEnum.FRAGIL,
    [PenalidadeEnergiaEnum.GUARDA_BAIXA]: CondicaoEnum.EXPOSTO,
    [PenalidadeEnergiaEnum.ENRIJECIDO]: CondicaoEnum.ENRIJECIDO,
    [PenalidadeEnergiaEnum.ZONZO]: CondicaoEnum.ABALADO,
};

/**
 * Se a penalidade que saiu rola de novo: a que é condição, em quem já está nela. As de valor se
 * acumulam.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Energia Negativa", Repetição.
 */
export function deveRepetirPenalidade(
    penalidade: PenalidadeEnergiaEnum, condicoes: readonly CondicaoEnum[],
): boolean {
    const condicao = penalidade === PenalidadeEnergiaEnum.PRESSAO_BAIXA
        ? CondicaoEnum.INCONSCIENTE : CONDICAO_DA_PENALIDADE[penalidade];
    return condicao !== undefined && condicoes.includes(condicao);
}

/**
 * As que ficam depois de recuperar Energia: cada faixa que saiu leva a penalidade dela, da mais
 * funda, a última, para a mais rasa.
 */
export function manterPenalidades<TPenalidade>(
    penalidades: readonly TPenalidade[], faixas: number,
): readonly TPenalidade[] {
    return penalidades.slice(0, Math.max(0, faixas));
}

/** Quantas vezes a penalidade saiu: as de valor se acumulam. */
export function contarPenalidade(
    penalidades: readonly PenalidadeEnergiaEnum[], qual: PenalidadeEnergiaEnum,
): number {
    return penalidades.filter((penalidade) => penalidade === qual).length;
}

/**
 * Dados que as penalidades de Energia negativa tiram dos testes. O Ofegante vai para o limite de
 * gasto, os Braços Pesados para o ataque e o Fora de Ritmo para o custo das habilidades.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Energia Negativa".
 */
export function listarBonusPenalidades(
    penalidades: readonly PenalidadeEnergiaEnum[],
): readonly BonusDto[] {
    return penalidades.flatMap((penalidade) =>
        (DADO_PERDIDO[penalidade] ?? []).map((atributo) => ({
            origem: PENALIDADES_ENERGIA[penalidade].nome,
            valor: -1,
            numero: NumeroAgenteEnum.DADOS_TESTE,
            atributo,
        })));
}

/** Condições que as penalidades trazem. Fonte: docs/core/sistema-v5.0.0.md — "Energia Negativa". */
export function listarCondicoesPenalidades(
    penalidades: readonly PenalidadeEnergiaEnum[],
): readonly CondicaoEnum[] {
    return penalidades.flatMap((penalidade) => CONDICAO_DA_PENALIDADE[penalidade] ?? []);
}
