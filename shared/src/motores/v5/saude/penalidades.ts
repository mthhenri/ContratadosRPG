import type { BonusDto as Bonus } from "../comum";
import { CondicaoEnum, NumeroAgenteEnum, PenalidadeEnergiaEnum } from "../enums";
import { CONDICAO_PENALIDADE, DADO_PERDIDO, PENALIDADES_ENERGIA } from "./penalidades.dados";

// O que as penalidades de Energia negativa fazem. Quantas o agente tem, quem diz é o
// `CalculadorEnergia`.
//
// Livro: "Energia Negativa".

/** A penalidade que saiu no 1D12. */
export function obterPenalidadeEnergia(d12: number): PenalidadeEnergiaEnum {
    const penalidade = Object.values(PenalidadeEnergiaEnum)[d12 - 1];

    if (!penalidade) throw new RangeError(`Resultado de D12 inválido: ${d12}`);

    return penalidade;
}

/** Se ela rola de novo: é uma condição, e o agente já está nela. As de valor se acumulam. */
export function deveRepetirPenalidade(
    penalidade: PenalidadeEnergiaEnum, condicoes: readonly CondicaoEnum[],
): boolean {
    // A Pressão Baixa dura um turno e por isso está fora da tabela, mas também é uma condição.
    const condicao = penalidade === PenalidadeEnergiaEnum.PRESSAO_BAIXA
        ? CondicaoEnum.INCONSCIENTE
        : CONDICAO_PENALIDADE[penalidade];

    return condicao !== undefined && condicoes.includes(condicao);
}

/**
 * As que ficam depois de recuperar Energia. Cada faixa que saiu leva a penalidade dela, da mais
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
 * Os dados que elas tiram dos testes. O Ofegante vai para o limite de gasto, os Braços Pesados para
 * o ataque e o Fora de Ritmo para o custo das habilidades.
 */
export function listarBonusPenalidades(
    penalidades: readonly PenalidadeEnergiaEnum[],
): readonly Bonus[] {
    return penalidades.flatMap((penalidade) => {
        const atributos = DADO_PERDIDO[penalidade] ?? [];

        return atributos.map((atributo) => ({
            origem: PENALIDADES_ENERGIA[penalidade].nome,
            valor: -1,
            numero: NumeroAgenteEnum.DADOS_TESTE,
            atributo,
        }));
    });
}

/** As condições que elas trazem. */
export function listarCondicoesPenalidades(
    penalidades: readonly PenalidadeEnergiaEnum[],
): readonly CondicaoEnum[] {
    return penalidades.flatMap((penalidade) => CONDICAO_PENALIDADE[penalidade] ?? []);
}
