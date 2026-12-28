import { montarContaLivre, type BonusDto, type NumeroAlvoDto } from "../comum";
import { type DanoAtaqueDto } from "../dano";
import { ItemEnum } from "../enums";
import {
    ARMAS, estaFuncionando, EXPLOSIVOS, listarBonusEquipamento, type ItemAgenteDto,
    type TipoDanoCompletoDto,
} from "../equipamento";
import { listarResistenciaPorItem } from "../habilidades";
import { calcularCura, ITENS_CURA } from "../recuperacao";
import { calcularAtaqueAgente, calcularExplosivoAgente } from "./ataque";
import type { NumeroItemDto, NumerosItemCalcularDto, NumerosItemDto } from "./ficha.dtos";
import { nomearNumero } from "./numeros";

const SEM_ATAQUE = { alcance: null, raio: null } as const;

/** Os tipos de um dano: dois quando a troca é pela metade. */
function listarTipos({ tipo, troca }: DanoAtaqueDto): readonly TipoDanoCompletoDto[] {
    return [...(tipo ? [tipo] : []), ...(troca && !troca.inteira ? [troca.tipo] : [])];
}

function montarNumeroDano(dano: DanoAtaqueDto): NumeroItemDto {
    return { rotulo: "Dano", valor: dano.formula, tipos: listarTipos(dano), soma: false };
}

/** Os bônus somados por número da ficha, na ordem em que aparecem. */
export function agruparBonus(bonus: readonly BonusDto[]): readonly NumeroItemDto[] {
    const grupos = new Map<string, BonusDto[]>();
    for (const item of bonus) {
        const rotulo = nomearNumero(item satisfies NumeroAlvoDto);
        grupos.set(rotulo, [...(grupos.get(rotulo) ?? []), item]);
    }
    return [...grupos].map(([rotulo, itens]) => ({
        rotulo,
        valor: montarContaLivre(itens.map(({ origem, valor }) => ({ origem, valor }))),
        tipos: [],
        soma: true,
    }));
}

/**
 * Os números que a ficha mostra ao lado de um item, como se ele estivesse em uso e inteiro: o dano
 * de quem ataca, a cura e o que ele soma na ficha.
 */
export function calcularNumerosItem(
    { agente, calculado, item: original }: NumerosItemCalcularDto,
): NumerosItemDto {
    const item: ItemAgenteDto = {
        ...original, emUso: true, quebrado: false, quantidade: Math.max(1, original.quantidade),
    };
    const outros = (agente.itens ?? []).filter(({ id }) => id !== item.id);
    const comItem = { ...agente, itens: [...outros, item] };

    if (item.item in EXPLOSIVOS) {
        const lancador = item.item === ItemEnum.MISSIL
            ? outros.find((outro) => outro.item === ItemEnum.BAZUCA && estaFuncionando(outro))
            : undefined;
        const { explosivo: { alcance, dano, raio } } = calcularExplosivoAgente({
            agente: comItem, calculado, explosivoId: item.id, lancadorId: lancador?.id,
        });
        return { numeros: dano ? [montarNumeroDano(dano)] : [], alcance, raio };
    }
    const bonus = agruparBonus(listarBonusEquipamento({
        itens: [item], resistenciaPorItem: listarResistenciaPorItem(calculado.habilidades),
    }));
    if (item.item in ARMAS || item.item === ItemEnum.ACESSORIO_DE_COMBATE) {
        const { alcance, dano } = calcularAtaqueAgente({
            agente: comItem, calculado, armaId: item.id,
        });
        return { numeros: [montarNumeroDano(dano), ...bonus], alcance, raio: null };
    }
    if (item.item in ITENS_CURA) {
        const valor = calcularCura({ item: item.item, atributos: calculado.atributos });
        return { ...SEM_ATAQUE, numeros: [{ rotulo: "Cura", valor, tipos: [], soma: false }] };
    }
    return { ...SEM_ATAQUE, numeros: bonus };
}
