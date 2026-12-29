import { CalculadorNumerosItem } from "./calculador-numeros-item";
import type { NumerosItemCalcularDto, NumerosItemDto } from "./ficha.dtos";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um item, para saber o que a ficha mostra ao lado dele. */
export function calcularNumerosItem(
    { agente, calculado, item }: NumerosItemCalcularDto,
): NumerosItemDto {
    return new CalculadorNumerosItem(agente, calculado).calcular(item);
}
