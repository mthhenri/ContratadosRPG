import type { BonusDto } from "../comum";
import type { AtributoEnum, CondicaoEnum } from "../enums";
import { CalculadorCondicoes } from "./calculador-condicoes";
import type { CondicaoVigenteDto, CondicoesAgenteDto, RestricoesDto } from "./estado.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor as condições, para saber quais estão em vigor. */
export function listarCondicoesVigentes(dto: CondicoesAgenteDto): readonly CondicaoVigenteDto[] {
    return new CalculadorCondicoes(dto).vigentes;
}

/** Repassa ao motor as condições, para saber se uma delas está em vigor. */
export function temCondicao(dto: CondicoesAgenteDto, condicao: CondicaoEnum): boolean {
    return new CalculadorCondicoes(dto).temCondicao(condicao);
}

/** Repassa ao motor as condições, para saber o que elas tiram dos números da ficha. */
export function listarBonusCondicoes(dto: CondicoesAgenteDto): readonly BonusDto[] {
    return new CalculadorCondicoes(dto).listarBonus();
}

/** Repassa ao motor as condições em vigor, para saber o dado que a Ver Sem Olhos devolve. */
export function calcularDadosVerSemOlhos(
    vigentes: readonly CondicaoVigenteDto[], atributo: AtributoEnum,
): 0 | 1 {
    const condicoes = vigentes.map(({ condicao }) => condicao);

    return new CalculadorCondicoes({ condicoes }).calcularDadoDevolvido(atributo);
}

/** Repassa ao motor as condições, para saber o que o agente ainda pode fazer. */
export function obterRestricoes(dto: CondicoesAgenteDto): RestricoesDto {
    return new CalculadorCondicoes(dto).obterRestricoes();
}
