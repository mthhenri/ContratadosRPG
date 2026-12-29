import { repetirAtributo } from "../atributos";
import { BaseAgente, type ContaDto, type ModificadoresDto } from "../comum";
import { ReacaoEnum } from "../enums";
import { CalculadorDano } from "./calculador-dano";
import { CalculadorDefesa } from "./calculador-defesa";
import type {
    DanoRecebidoCalcularDto, DanoRecebidoDto, DefesaCalcularDto, ReacaoCalcularDto, ResistenciasDto,
} from "./defesa.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o Nível, os bônus e os ajustes, para saber a Defesa. */
export function calcularDefesa({ nivel, bonus, ajustes }: DefesaCalcularDto): ContaDto {
    const agente = new BaseAgente(nivel, repetirAtributo(0), { bonus, ajustes });

    return new CalculadorDefesa(agente).calcularDefesa();
}

/** Repassa ao motor o agente, para saber uma das três reações. */
export function calcularReacao(dto: ReacaoCalcularDto): ContaDto {
    const { reacao, nivel, atributos, bonus, ajustes } = dto;
    const motor = new CalculadorDefesa(new BaseAgente(nivel, atributos, { bonus, ajustes }));

    switch (reacao) {
        case ReacaoEnum.ESQUIVAR: return motor.calcularEsquivar();
        case ReacaoEnum.BLOQUEAR: return motor.calcularBloquear();
        case ReacaoEnum.RESISTIR: return motor.calcularResistir();
    }
}

/** Repassa ao motor os bônus e os ajustes, para saber as resistências. */
export function calcularResistencias({ bonus, ajustes }: ModificadoresDto): ResistenciasDto {
    const agente = new BaseAgente(0, repetirAtributo(0), { bonus, ajustes });

    return new CalculadorDefesa(agente).calcularResistencias();
}

/** Repassa ao motor o golpe e a proteção de quem o recebe, que aqui chegam juntos. */
export function calcularDanoRecebido(dto: DanoRecebidoCalcularDto): DanoRecebidoDto {
    const { total, partes, parcelas } = new CalculadorDano(dto, dto);

    return { total, partes, parcelas };
}
