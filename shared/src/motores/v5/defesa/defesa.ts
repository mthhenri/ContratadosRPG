import { CalculadorDano } from "./calculador-dano";
import type { DanoRecebidoCalcularDto, DanoRecebidoDto } from "./defesa.dtos";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o golpe e a proteção de quem o recebe, que aqui chegam juntos. */
export function calcularDanoRecebido(dto: DanoRecebidoCalcularDto): DanoRecebidoDto {
    const { total, partes, parcelas } = new CalculadorDano(dto, dto);

    return { total, partes, parcelas };
}
