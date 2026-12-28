import type { BonusDto } from "../comum";
import { AtributoEnum, CondicaoEnum, NumeroAgenteEnum, PenalidadeEnergiaEnum } from "../enums";

const { FORCA, LUTA, MEDICINA, PONTARIA, SENTIDOS } = AtributoEnum;

/** Penalidades que tiram 1 dado de alguns testes. */
const DADO_PERDIDO: Readonly<Partial<Record<PenalidadeEnergiaEnum, {
    readonly nome: string;
    readonly atributos: readonly AtributoEnum[];
}>>> = {
    [PenalidadeEnergiaEnum.CAIMBRA]: { nome: "Cãimbra", atributos: [FORCA, LUTA] },
    [PenalidadeEnergiaEnum.MAOS_TREMENDO]: {
        nome: "Mãos Tremendo", atributos: [LUTA, PONTARIA, MEDICINA],
    },
    [PenalidadeEnergiaEnum.VISAO_TURVA]: { nome: "Visão Turva", atributos: [SENTIDOS, PONTARIA] },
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
    return penalidades.flatMap((penalidade) => {
        const perda = DADO_PERDIDO[penalidade];
        return (perda?.atributos ?? []).map((atributo) => ({
            origem: perda!.nome, valor: -1, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
        }));
    });
}

/** Condições que as penalidades trazem. Fonte: docs/core/sistema-v5.0.0.md — "Energia Negativa". */
export function listarCondicoesPenalidades(
    penalidades: readonly PenalidadeEnergiaEnum[],
): readonly CondicaoEnum[] {
    return penalidades.flatMap((penalidade) => CONDICAO_DA_PENALIDADE[penalidade] ?? []);
}
