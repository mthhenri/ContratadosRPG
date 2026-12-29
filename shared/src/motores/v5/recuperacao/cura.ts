import type { ContaFormulaDto } from "../comum";
import { CalculadorCura } from "./calculador-cura";
import type { CuraCalcularDto } from "./recuperacao.dtos";

export { ITENS_CURA } from "./cura.dados";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um item de cura e quem o usa. */
export function calcularCura(
    { atributos, esterilizante, falha, habilidades, item }: CuraCalcularDto,
): ContaFormulaDto {
    return new CalculadorCura(item, { atributos, habilidades }).calcular({ esterilizante, falha });
}
