import type { BonusDto } from "../comum";
import { CalculadorEquipamento } from "./calculador-equipamento";
import { ConferidorEquipamento } from "./conferidor-equipamento";
import type { BonusEquipamentoListarDto, ItensEmUsoValidarDto } from "./equipamento.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os itens, para saber o que eles mudam na ficha. */
export function listarBonusEquipamento(dto: BonusEquipamentoListarDto): readonly BonusDto[] {
    return new CalculadorEquipamento(dto).listarBonus();
}

/** Repassa ao motor os itens, para saber o que não fecha no uso deles. */
export function validarItensEmUso(dto: ItensEmUsoValidarDto): readonly string[] {
    return new ConferidorEquipamento(dto).listarProblemas();
}
