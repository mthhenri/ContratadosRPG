import { CalculadorFicha } from "./calculador-ficha";
import type {
    AgenteCalculadoDto, AgenteCalcularDto, AgenteEmJogoDto, AgenteResumoDto,
} from "./ficha.dtos";
import { montarResumo, resumirEmJogo } from "./resumo";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o agente, para calcular a ficha inteira. */
export function calcularAgente(dto: AgenteCalcularDto): AgenteCalculadoDto {
    return new CalculadorFicha(dto).calcular();
}

/** Repassa ao motor o agente, para saber os números principais. */
export function resumirAgente(dto: AgenteCalcularDto): AgenteResumoDto {
    return montarResumo(dto.nivel, calcularAgente(dto));
}

/** Repassa ao motor o agente, para saber o que as listas e o combate mostram. */
export function resumirAgenteEmJogo(dto: AgenteCalcularDto): AgenteEmJogoDto {
    return resumirEmJogo(dto.nivel, calcularAgente(dto));
}
