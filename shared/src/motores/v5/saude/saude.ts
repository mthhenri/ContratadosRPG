import { SAUDE_POR_CLASSE } from "../classes";
import { dividirParaBaixo, filtrarBonus, montarConta, type ContaDto, type ParcelaDto } from "../comum";
import { NumeroAgenteEnum, PenalidadeEnergiaEnum } from "../enums";
import type {
    EnergiaMaximaCalcularDto, FaixasNegativasContarDto, LimiteGastoCalcularDto, MachucadoAvaliarDto,
    VidaMaximaCalcularDto,
} from "./saude.dtos";

/** O corte da Sanidade nunca leva o limite de gasto abaixo disto. */
const LIMITE_GASTO_MINIMO_SANIDADE = 2;
/** O Ofegante, da Energia negativa, tem mínimo próprio. */
const LIMITE_GASTO_MINIMO_OFEGANTE = 1;

function montarPorNivel(origem: string, nivel: number, porNivel: number): ParcelaDto {
    return { origem, valor: nivel * porNivel, detalhe: `${nivel} Níveis × ${porNivel}` };
}

/**
 * Vida máxima = Base + VIG × 3 + Nível × (Progressão + VIG ÷ 2). A divisão vai para baixo dentro
 * do ganho por Nível, antes de multiplicar. Bônus por Nível, como o do Tanque, valem para todos os
 * Níveis.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Vida".
 */
export function calcularVidaMaxima(dto: VidaMaximaCalcularDto): ContaDto {
    const { vidaBase, vidaProgressao } = SAUDE_POR_CLASSE[dto.classe];
    const porNivel = filtrarBonus({ numero: NumeroAgenteEnum.VIDA_POR_NIVEL }, dto);
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.VIDA_MAXIMA },
        base: [
            { origem: "Base da classe", valor: vidaBase },
            { origem: "Vigor", valor: dto.vigor * 3, detalhe: `${dto.vigor} × 3` },
            montarPorNivel("Progressão da classe", dto.nivel, vidaProgressao),
            montarPorNivel("Vigor por Nível", dto.nivel, dividirParaBaixo(dto.vigor, 2)),
            ...porNivel.map(({ origem, valor }) => montarPorNivel(origem, dto.nivel, valor)),
        ],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/** Piso da Energia máxima: Nível ÷ 2 + 1. Limita só o que os fragmentos tiram. */
export function calcularPisoEnergia(nivel: number): number {
    return dividirParaBaixo(nivel, 2) + 1;
}

/**
 * Parcelas da Energia máxima antes de fragmentos, bônus e ajuste. É com este número que a Anomalia
 * compara.
 */
function montarEnergiaDaRegra(dto: EnergiaMaximaCalcularDto): ParcelaDto[] {
    const { energiaBase, energiaProgressao } = SAUDE_POR_CLASSE[dto.classe];
    return [
        { origem: "Base da classe", valor: energiaBase },
        { origem: "Destreza", valor: dto.destreza * 2, detalhe: `${dto.destreza} × 2` },
        montarPorNivel("Progressão da classe", dto.nivel, energiaProgressao),
        montarPorNivel("Destreza por Nível", dto.nivel, dividirParaBaixo(dto.destreza, 3)),
    ];
}

/** Energia máxima sem descontar os fragmentos. */
export function calcularEnergiaSemFragmentos(dto: EnergiaMaximaCalcularDto): number {
    return montarEnergiaDaRegra(dto).reduce((total, parcela) => total + parcela.valor, 0);
}

/**
 * Energia máxima = Base + DES × 2 + Nível × (Progressão + DES ÷ 3), menos os fragmentos, que nunca
 * a levam abaixo do piso.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Energia e Limites de Energia" e "Anomalia Biológica e
 * Metamorfose".
 */
export function calcularEnergiaMaxima(dto: EnergiaMaximaCalcularDto): ContaDto {
    const base = montarEnergiaDaRegra(dto);
    const cheia = calcularEnergiaSemFragmentos(dto);
    const desconto = Math.min(
        dto.custoFragmentos ?? 0,
        Math.max(0, cheia - calcularPisoEnergia(dto.nivel)),
    );
    if (desconto > 0) base.push({ origem: "Fragmentos", valor: -desconto });
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.ENERGIA_MAXIMA },
        base,
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/** Machucado é ter menos da metade da Vida máxima; na metade exata, ainda não está. */
export function estaMachucado(dto: MachucadoAvaliarDto): boolean {
    return dto.vidaAtual * 2 < dto.vidaMaxima;
}

/**
 * Limite de gasto por rodada = 2 + Nível, mais os bônus. O corte da Sanidade para em 2, e o
 * Ofegante, em 1.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Limite de Gasto", "Energia Negativa" e "Medo".
 */
export function calcularLimiteGasto(dto: LimiteGastoCalcularDto): ContaDto {
    const alvo = { numero: NumeroAgenteEnum.LIMITE_GASTO };
    const base: ParcelaDto[] = [{ origem: "Base", valor: 2 }, { origem: "Nível", valor: dto.nivel }];
    for (const { origem, valor } of filtrarBonus(alvo, dto)) base.push({ origem, valor });

    let total = base.reduce((soma, parcela) => soma + parcela.valor, 0);
    const descontar = (origem: string, valor: number, minimo: number): void => {
        const desconto = Math.min(valor, Math.max(0, total - minimo));
        if (desconto === 0) return;
        base.push({ origem, valor: -desconto });
        total -= desconto;
    };
    descontar("Medo ou Trauma", dto.corteSanidade ?? 0, LIMITE_GASTO_MINIMO_SANIDADE);
    descontar("Ofegante", dto.ofegantes ?? 0, LIMITE_GASTO_MINIMO_OFEGANTE);
    return montarConta({ alvo, base, ajustes: dto.ajustes });
}

/**
 * Tamanho de uma faixa de Energia negativa: 2 + Nível. Os bônus do limite de gasto não mexem nela.
 */
export function calcularFaixaEnergiaNegativa(nivel: number): number {
    return 2 + nivel;
}

/** Quantas faixas de Energia negativa estão completas. Cada uma tem uma penalidade. */
export function contarFaixasNegativas(dto: FaixasNegativasContarDto): number {
    if (dto.energiaAtual >= 0) return 0;
    return dividirParaBaixo(-dto.energiaAtual, calcularFaixaEnergiaNegativa(dto.nivel));
}

/** Penalidade de Energia negativa que saiu no 1D12. */
export function obterPenalidadeEnergia(d12: number): PenalidadeEnergiaEnum {
    const penalidade = Object.values(PenalidadeEnergiaEnum)[d12 - 1];
    if (!penalidade) throw new RangeError(`Resultado de D12 inválido: ${d12}`);
    return penalidade;
}
