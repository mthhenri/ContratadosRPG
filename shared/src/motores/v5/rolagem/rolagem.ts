import type {
    FormulaRoladaDto, FormulaRolarDto, TesteRoladoDto, TesteRolarDto,
} from "./rolagem.dtos";
import { RoladorDados, type SorteioDado } from "./rolador-dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um teste, para rolar. */
export function rolarTeste(teste: TesteRolarDto, sortear?: SorteioDado): TesteRoladoDto {
    return new RoladorDados(sortear).rolarTeste(teste);
}

/** Repassa ao motor um teste que usa o dado guardado da Memória Perfeita. */
export function usarDadoGuardado(teste: TesteRolarDto, valor: number): TesteRoladoDto {
    return new RoladorDados().usarDadoGuardado(teste, valor);
}

/** Repassa ao motor um teste que já saiu, para usar a Segunda Chance. */
export function usarSegundaChance(teste: TesteRoladoDto, sortear?: SorteioDado): TesteRoladoDto {
    return new RoladorDados(sortear).usarSegundaChance(teste);
}

/** Repassa ao motor um teste que já saiu, para trocar um dado. */
export function rerolarDadoTeste(
    teste: TesteRoladoDto, indice: number, sortear?: SorteioDado,
): TesteRoladoDto {
    return new RoladorDados(sortear).rerolarDadoTeste(teste, indice);
}

/** Repassa ao motor um dano ou uma cura, para rolar. */
export function rolarFormula(entrada: FormulaRolarDto, sortear?: SorteioDado): FormulaRoladaDto {
    return new RoladorDados(sortear).rolarFormula(entrada);
}

/** Repassa ao motor um dano ou uma cura que já saiu, para trocar um dado. */
export function rerolarDadoFormula(
    rolada: FormulaRoladaDto, indice: number, sortear?: SorteioDado,
): FormulaRoladaDto {
    return new RoladorDados(sortear).rerolarDadoFormula(rolada, indice);
}

/** Repassa ao motor duas rolagens, para juntar numa conta só. */
export function juntarRoladas(
    primeira: FormulaRoladaDto, segunda: FormulaRoladaDto,
): FormulaRoladaDto {
    return new RoladorDados().juntarRoladas(primeira, segunda);
}
