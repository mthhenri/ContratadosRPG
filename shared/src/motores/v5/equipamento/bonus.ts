import { ConferidorEquipamento } from "./conferidor-equipamento";
import type { ItensEmUsoValidarDto } from "./equipamento.dtos";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os itens, para saber o que não fecha no uso deles. */
export function validarItensEmUso(dto: ItensEmUsoValidarDto): readonly string[] {
    return new ConferidorEquipamento(dto).listarProblemas();
}
