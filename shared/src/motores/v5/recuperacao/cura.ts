import {
    type BonusDto, type ContaFormulaDto, criarParcelaDados, criarParcelaFixa, dividirParaBaixo,
    type ParcelaFormulaDto, somarFormulas, subirDegraus,
} from "../comum";
import {
    AtributoEnum, HabilidadeEnum, ItemEnum, NumeroAgenteEnum, TipoDanoEnum,
} from "../enums";
import type { BonusItensAtivosListarDto, CuraCalcularDto, ItemCuraDto } from "./recuperacao.dtos";

function criarItemCura(
    quantidade: number, faces: number, multiplicadorMedicina = 0, dt: number | null = null,
    testeMorrendo?: ItemCuraDto["testeMorrendo"],
): ItemCuraDto {
    return {
        dados: { quantidade, faces }, multiplicadorMedicina, dt,
        ...(testeMorrendo && { testeMorrendo }),
    };
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Itens de Cura". */
export const ITENS_CURA: Readonly<Partial<Record<ItemEnum, ItemCuraDto>>> = {
    [ItemEnum.BANDAGEM]: criarItemCura(2, 6),
    [ItemEnum.SPRAY_MEDICINAL]: criarItemCura(1, 12),
    [ItemEnum.GEL_CICATRIZANTE]: criarItemCura(3, 6),
    [ItemEnum.POMADA_MEDICA]: criarItemCura(3, 8, 1, 10),
    [ItemEnum.KIT_MEDICO]: criarItemCura(4, 10, 2, 15, { dados: 1, valor: 3 }),
    [ItemEnum.REANIMADOR]: criarItemCura(6, 10, 2, 20, { dados: 1, valor: 5 }),
    [ItemEnum.MALHA_REGENERATIVA]: criarItemCura(8, 10, 2, 25, { dados: 2, valor: 10 }),
    [ItemEnum.UNIDADE_MEDICA_PORTATIL]: criarItemCura(8, 12, 3, 30, { dados: 2, valor: 15 }),
};

/** O que sobe um degrau dos dados e o atributo que soma quando eles já são D12. */
const SOBE_DEGRAU: readonly (readonly [HabilidadeEnum, string, AtributoEnum])[] = [
    [HabilidadeEnum.CURANDEIRO, "Curandeiro", AtributoEnum.MEDICINA],
    [HabilidadeEnum.FLUIDO_MEDICINAL, "Fluido Medicinal", AtributoEnum.VIGOR],
];
const SOMA_MEDICINA: readonly (readonly [HabilidadeEnum, string, number])[] = [
    [HabilidadeEnum.COMPETENTE, "Competente", 2],
    [HabilidadeEnum.PRIMEIROS_SOCORROS, "Primeiros Socorros", 1],
];
const FACES_MAXIMAS = 12;

/**
 * Cura de um item, com as habilidades de quem usa. Na falha, os dados descem um degrau e o item
 * perde um multiplicador de Medicina; só depois entram os aumentos de degrau. O crítico maximiza os
 * dados: é o `calcularMaximo` desta fórmula. A Medicina negativa pesa no item, nunca na habilidade.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Itens Medicinais" e "Utilização de Itens de Cura".
 */
export function calcularCura(dto: CuraCalcularDto): ContaFormulaDto {
    const item = ITENS_CURA[dto.item];
    if (!item) throw new RangeError(`${dto.item} não é um item de cura.`);
    const { atributos, habilidades = [], falha } = dto;
    const { quantidade } = item.dados;
    const medicina = atributos.MEDICINA;

    let faces = falha ? subirDegraus(item.dados.faces, -1) : item.dados.faces;
    const fixas: ParcelaFormulaDto[] = [];
    const multiplicador = Math.max(0, item.multiplicadorMedicina - (falha ? 1 : 0));
    if (multiplicador > 0) fixas.push(criarParcelaFixa("Medicina", medicina * multiplicador));

    const degraus = SOBE_DEGRAU
        .filter(([habilidade]) => habilidades.includes(habilidade))
        .map(([, origem, atributo]) => ({ origem, valor: Math.max(0, atributos[atributo]) }));
    if (dto.esterilizante) degraus.push({ origem: "Esterilizante Medicinal", valor: medicina });
    for (const { origem, valor } of degraus) {
        if (faces === FACES_MAXIMAS) fixas.push(criarParcelaFixa(origem, valor));
        else faces = subirDegraus(faces, 1);
    }
    for (const [habilidade, origem, vezes] of SOMA_MEDICINA) {
        if (!habilidades.includes(habilidade)) continue;
        fixas.push(criarParcelaFixa(origem, Math.max(0, medicina) * vezes));
    }
    return somarFormulas([criarParcelaDados("Item", quantidade, faces), ...fixas]);
}

/**
 * Bônus de quem está sob o efeito de um item tomado: Estimulante Potente, Solução Energizante,
 * Supressor Cognitivo e Carga Vital, com o que ela cobra no fim. A Adrenalina age no ataque, e o
 * que vale enquanto se usa o item é do equipamento.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Outros Itens Medicinais" e "Itens Operacionais".
 */
export function listarBonusItensAtivos(dto: BonusItensAtivosListarDto): readonly BonusDto[] {
    const { nivel, atributos } = dto;
    const metadeNivel = dividirParaBaixo(nivel, 2);
    const efeitos: Partial<Record<ItemEnum, BonusDto>> = {
        [ItemEnum.ESTIMULANTE_POTENTE]: {
            origem: "Estimulante Potente", valor: 5 + metadeNivel,
            numero: NumeroAgenteEnum.RESISTENCIA_DANO,
        },
        [ItemEnum.SOLUCAO_ENERGIZANTE]: {
            origem: "Solução Energizante", valor: Math.max(0, atributos.VIGOR - 1),
            numero: NumeroAgenteEnum.RESISTENCIA_DANO,
        },
        [ItemEnum.SUPRESSOR_COGNITIVO]: {
            origem: "Supressor Cognitivo", valor: Math.max(0, atributos.VONTADE - 1),
            numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.MENTAL,
        },
        [ItemEnum.CARGA_VITAL]: {
            origem: "Carga Vital", valor: 2 + metadeNivel, numero: NumeroAgenteEnum.LIMITE_GASTO,
        },
    };
    const cansaco = [AtributoEnum.DESTREZA, AtributoEnum.FORCA].map((atributo): BonusDto => ({
        origem: "Fim da Carga Vital", valor: -1, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
    }));
    return [
        ...dto.itens.flatMap((item) => efeitos[item] ?? []),
        ...(dto.posCargaVital ? cansaco : []),
    ];
}
