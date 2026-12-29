import type { ContaDto } from "../comum";
import { CalculadorInventario } from "./calculador-inventario";
import type { PesoItemCalcularDto } from "./equipamento.dtos";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os itens, para saber o peso de uma unidade de um deles. */
export function calcularPesoItem({ item, itens, paiol }: PesoItemCalcularDto): ContaDto {
    return new CalculadorInventario({ itens, paiol }).calcularPeso(item);
}
