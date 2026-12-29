import { CalculadorAtaqueAgente } from "./calculador-ataque-agente";
import type {
    AtaqueAgenteCalculadoDto, AtaqueAgenteCalcularDto, AtaquePersonalizadoCalcularDto,
    ExplosivoAgenteCalculadoDto, ExplosivoAgenteCalcularDto,
} from "./ficha.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um ataque do agente. Sem arma, é o soco. */
export function calcularAtaqueAgente(dto: AtaqueAgenteCalcularDto): AtaqueAgenteCalculadoDto {
    const { adjacente, agente, armaId, arremesso, calculado, ...situacao } = dto;
    const calculador = new CalculadorAtaqueAgente(agente, calculado, situacao);

    if (armaId === undefined) return calculador.calcularSoco(adjacente);

    return calculador.calcularArma({ armaId, arremesso, adjacente });
}

/** Repassa ao motor o ataque de um item inventado na mesa. */
export function calcularAtaquePersonalizado(
    dto: AtaquePersonalizadoCalcularDto,
): AtaqueAgenteCalculadoDto {
    const { adjacente, agente, ataque, calculado, nome, ...situacao } = dto;

    return new CalculadorAtaqueAgente(agente, calculado, situacao)
        .calcularPersonalizado({ nome, ...ataque }, adjacente);
}

/** Repassa ao motor um explosivo do agente. */
export function calcularExplosivoAgente(
    dto: ExplosivoAgenteCalcularDto,
): ExplosivoAgenteCalculadoDto {
    const { agente, calculado, explosivoId, lancadorId, ...situacao } = dto;

    return new CalculadorAtaqueAgente(agente, calculado, situacao)
        .calcularExplosivo({ explosivoId, lancadorId });
}
