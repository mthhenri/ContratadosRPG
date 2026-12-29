import { BaseAgente, type BonusDto, type ContaFormulaDto } from "../comum";
import { CalculadorCura } from "./calculador-cura";
import { listarBonusTomados, listarCansacoCarga } from "./itens-tomados";
import type { BonusItensAtivosListarDto, CuraCalcularDto } from "./recuperacao.dtos";

export { ITENS_CURA } from "./cura.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um item de cura e quem o usa. */
export function calcularCura(
    { atributos, esterilizante, falha, habilidades, item }: CuraCalcularDto,
): ContaFormulaDto {
    return new CalculadorCura(item, { atributos, habilidades }).calcular({ esterilizante, falha });
}

/** Repassa ao motor os itens que o agente tomou, para saber o que eles somam. */
export function listarBonusItensAtivos(
    { atributos, itens, nivel, posCargaVital }: BonusItensAtivosListarDto,
): readonly BonusDto[] {
    const agente = new BaseAgente(nivel, atributos);

    return [...listarBonusTomados(agente, itens), ...(posCargaVital ? listarCansacoCarga() : [])];
}
