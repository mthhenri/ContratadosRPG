import { repetirAtributo } from "../atributos";
import { BaseAgente } from "../comum";
import type { FormulaRoladaDto, SorteioDado } from "../rolagem";
import type { IniciativaParticipanteDto } from "../testes";
import { CalculadorIniciativa } from "./calculador-iniciativa";
import type {
    AvulsoIniciativaCalculadaDto, AvulsoIniciativaDto, CondicaoEmCombateDto,
    CondicaoEmCombateMontarDto, IniciativaRerolarDto,
} from "./combate.dtos";
import { contarTurnoCondicoes, montarCondicaoCombate } from "./condicoes-combate";
import { estaoEmpatados } from "./ordem-rodada";
import { rerolarDados, rerolarPiores } from "./rerolagem";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um inimigo avulso, para saber o que ele rola na Iniciativa. */
export function calcularIniciativaAvulso(
    { destreza, sentidos }: AvulsoIniciativaDto,
): AvulsoIniciativaCalculadaDto {
    const atributos = { ...repetirAtributo(destreza), SENTIDOS: sentidos };
    const iniciativa = new CalculadorIniciativa(new BaseAgente(0, atributos));

    return { formula: iniciativa.montarFormula(), rerolagens: iniciativa.contarRerolagens() };
}

/** Repassa ao motor os dados que a pessoa quer rolar de novo. */
export function rerolarIniciativa(
    dto: IniciativaRerolarDto, sortear?: SorteioDado,
): FormulaRoladaDto {
    return rerolarDados(dto, sortear);
}

/** Repassa ao motor a Iniciativa rolada, para trocar os piores dados. */
export function rerolarPioresIniciativa(
    rolada: FormulaRoladaDto, rerolagens: number, sortear?: SorteioDado,
): FormulaRoladaDto {
    return rerolarPiores(rolada, rerolagens, sortear);
}

/** Repassa ao motor os dois, para saber se a ordem entre eles é da mesa. */
export function empatamNaIniciativa(
    primeiro: IniciativaParticipanteDto, segundo: IniciativaParticipanteDto,
): boolean {
    return estaoEmpatados(primeiro, segundo);
}

/** Repassa ao motor uma condição da ficha, para mostrar no combate. */
export function montarCondicaoEmCombate(dto: CondicaoEmCombateMontarDto): CondicaoEmCombateDto {
    return montarCondicaoCombate(dto);
}

/** Repassa ao motor as condições de quem não tem ficha, para contar um turno. */
export function passarTurnoCondicoes<
    TCondicao extends { readonly rodadasRestantes: number | null },
>(condicoes: readonly TCondicao[]): {
    readonly condicoes: readonly TCondicao[]; readonly expiradas: readonly TCondicao[];
} {
    return contarTurnoCondicoes(condicoes);
}
