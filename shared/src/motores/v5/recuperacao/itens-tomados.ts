import { dividirParaBaixo, type BaseAgente, type BonusDto as Bonus } from "../comum";
import { AtributoEnum, ItemEnum, NumeroAgenteEnum, TipoDanoEnum } from "../enums";

// O que somam os itens que o agente tomou. A Adrenalina age no ataque, e o que vale enquanto se usa
// o item é do equipamento.
//
// Livro: "Outros Itens Medicinais" e "Itens Operacionais".

/** Os bônus de cada item com o efeito em vigor. */
export function listarBonusTomados(
    agente: BaseAgente, itens: readonly ItemEnum[],
): readonly Bonus[] {
    return itens.flatMap((item) => obterBonus(agente, item) ?? []);
}

/** A Carga Vital, depois que acaba, tira 1 dado de Destreza e de Força. */
export function listarCansacoCarga(): readonly Bonus[] {
    return [AtributoEnum.DESTREZA, AtributoEnum.FORCA].map((atributo) => ({
        origem: "Fim da Carga Vital", valor: -1, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
    }));
}

function obterBonus({ atributos, nivel }: BaseAgente, item: ItemEnum): Bonus | null {
    const metadeNivel = dividirParaBaixo(nivel, 2);

    switch (item) {
        // Resistência a dano = 5 + Nível ÷ 2.
        case ItemEnum.ESTIMULANTE_POTENTE: return {
            origem: "Estimulante Potente", valor: 5 + metadeNivel,
            numero: NumeroAgenteEnum.RESISTENCIA_DANO,
        };

        // Resistência a dano = Vigor − 1.
        case ItemEnum.SOLUCAO_ENERGIZANTE: return {
            origem: "Solução Energizante", valor: Math.max(0, atributos.VIGOR - 1),
            numero: NumeroAgenteEnum.RESISTENCIA_DANO,
        };

        // Resistência a dano Mental = Vontade − 1.
        case ItemEnum.SUPRESSOR_COGNITIVO: return {
            origem: "Supressor Cognitivo", valor: Math.max(0, atributos.VONTADE - 1),
            numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.MENTAL,
        };

        // Limite de gasto = 2 + Nível ÷ 2.
        case ItemEnum.CARGA_VITAL: return {
            origem: "Carga Vital", valor: 2 + metadeNivel, numero: NumeroAgenteEnum.LIMITE_GASTO,
        };

        default: return null;
    }
}
