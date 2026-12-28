import { type ContaDto, dividirParaBaixo, montarConta, montarContaLivre } from "../comum";
import { DescansoEnum, ItemEnum, LocalDescansoEnum, NumeroAgenteEnum } from "../enums";
import type {
    DescansoMultiplicadoresCalcularDto, EnergeticoDto, MultiplicadoresDescansoDto,
    RecuperacaoCalcularDto, UnidadesDescansoCalcularDto, UnidadesDescansoDto,
} from "./recuperacao.dtos";

/** Fonte: docs/core/sistema-v5.0.0.md — "Descanso". */
export const DESCANSOS: Readonly<Record<DescansoEnum, MultiplicadoresDescansoDto>> = {
    [DescansoEnum.CURTO]: { energia: 2, vida: 0 },
    [DescansoEnum.MEDIO]: { energia: 4, vida: 1 },
    [DescansoEnum.LONGO]: { energia: 8, vida: 3 },
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Descanso na Base". */
export const DESCANSO_NA_BASE: Readonly<Record<LocalDescansoEnum, MultiplicadoresDescansoDto>> = {
    [LocalDescansoEnum.ALOJAMENTO]: { energia: 2, vida: 1 },
    [LocalDescansoEnum.ENFERMARIA]: { energia: 1, vida: 2 },
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Itens Operacionais", Consumíveis. */
export const REFEICOES: Readonly<Partial<Record<ItemEnum, MultiplicadoresDescansoDto>>> = {
    [ItemEnum.REFEICAO]: { energia: 1, vida: 1 },
    [ItemEnum.RACAO_ENERGETICA]: { energia: 2, vida: 0 },
    [ItemEnum.REFEICAO_PROTEICA]: { energia: 0, vida: 2 },
    [ItemEnum.REFEICAO_COMPLETA]: { energia: 2, vida: 2 },
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Itens Operacionais", Consumíveis. */
export const ENERGETICOS: Readonly<Partial<Record<ItemEnum, EnergeticoDto>>> = {
    [ItemEnum.ENERGETICO_SIMPLES]: { multiplicador: 1, turnos: 1 },
    [ItemEnum.ENERGETICO_REFORCADO]: { multiplicador: 2, turnos: 1 },
    [ItemEnum.ENERGETICO_CONCENTRADO]: { multiplicador: 3, turnos: 1 },
    [ItemEnum.PILULA_DE_ADRENALINA]: { multiplicador: 2, turnos: 1 },
    [ItemEnum.ADESIVO_DE_LIBERACAO_LENTA]: { multiplicador: 1, turnos: 4 },
};
export const ENERGETICOS_POR_DIA = 3;

/**
 * Quanto vale 1× de descanso: 2 + Nível de Energia e VIG × 3 + Nível de Vida. A Força Interior sobe
 * o limite de gasto e não mexe aqui; o Dom de Sustento, Desperto, sim.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Descanso" e "Dom".
 */
export function calcularUnidadesDescanso(dto: UnidadesDescansoCalcularDto): UnidadesDescansoDto {
    const nivel = { origem: "Nível", valor: dto.nivel };
    const vigor = { origem: "Vigor", valor: dto.vigor * 3 };
    const falta = -(vigor.valor + dto.nivel);
    const vida: ContaDto = montarContaLivre(
        falta > 0 ? [vigor, nivel, { origem: "Mínimo", valor: falta }] : [vigor, nivel],
    );
    return {
        energia: montarConta({
            alvo: { numero: NumeroAgenteEnum.UNIDADE_ENERGIA },
            base: [{ origem: "Base", valor: 2 }, nivel],
            bonus: dto.bonus,
            ajustes: dto.ajustes,
        }),
        vida,
    };
}

/**
 * Multiplicadores de um descanso, com o lugar, a refeição e o que atrapalhou. Não ficam abaixo de
 * 0, e o curto só dá Vida com a Refeição Proteica: 1×, que o lugar insalubre ou a interrupção tira.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Descanso", "Descanso na Base" e "Itens Operacionais".
 */
export function calcularMultiplicadoresDescanso(
    dto: DescansoMultiplicadoresCalcularDto,
): MultiplicadoresDescansoDto {
    const curto = dto.tipo === DescansoEnum.CURTO;
    const lugar = dto.local ? DESCANSO_NA_BASE[dto.local]
        : dto.confortavel ? { energia: 1, vida: 1 } : { energia: 0, vida: 0 };
    /** A Refeição Completa só vale no descanso médio ou longo. */
    const comida = curto && dto.refeicao === ItemEnum.REFEICAO_COMPLETA ? undefined : dto.refeicao;
    const refeicao = (comida && REFEICOES[comida]) ?? { energia: 0, vida: 0 };
    const geral = (dto.equipamentoDescanso ? 1 : 0)
        - (dto.insalubre ? 1 : 0) - (dto.interrompido ? 1 : 0);
    const somar = (barra: keyof MultiplicadoresDescansoDto): number =>
        Math.max(0, DESCANSOS[dto.tipo][barra] + lugar[barra] + refeicao[barra] + geral);
    const vidaNoCurto = dto.refeicao === ItemEnum.REFEICAO_PROTEICA
        && !dto.insalubre && !dto.interrompido ? 1 : 0;
    return { energia: somar("energia"), vida: curto ? vidaNoCurto : somar("vida") };
}

/** Preço de uma refeição consumida no Refeitório. */
export function calcularPrecoRefeitorio(preco: number): number {
    return dividirParaBaixo(preco, 2);
}

/** Quanto entra na barra: a unidade vezes o multiplicador, sem passar do máximo. */
export function calcularRecuperacao(dto: RecuperacaoCalcularDto): number {
    return Math.min(dto.unidade * dto.multiplicador, Math.max(0, dto.maxima - dto.atual));
}
