import { repetirAtributo } from "../atributos/atributos";
import { BaseAgente, type ContaDto, type ModificadoresDto } from "../comum";
import { CalculadorInventario } from "./calculador-inventario";
import type { PesoCarregadoCalcularDto, PesoItemCalcularDto } from "./equipamento.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os itens, para saber o peso de uma unidade de um deles. */
export function calcularPesoItem({ item, itens, paiol }: PesoItemCalcularDto): ContaDto {
    return new CalculadorInventario({ itens, paiol }).calcularPeso(item);
}

/** Repassa ao motor os itens, para saber quanto o agente carrega. */
export function calcularPesoCarregado(dto: PesoCarregadoCalcularDto): number {
    return new CalculadorInventario(dto).calcularPesoCarregado();
}

/** Repassa ao motor a Força, para saber quanto o agente aguenta. */
export function calcularInventarioMaximo(
    { forca, bonus, ajustes }: ModificadoresDto & { readonly forca: number },
): ContaDto {
    const agente = new BaseAgente(0, repetirAtributo(forca), { bonus, ajustes });

    return new CalculadorInventario({ itens: [] }).calcularMaximo(agente);
}
