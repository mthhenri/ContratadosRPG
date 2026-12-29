import { repetirAtributo } from "../atributos";
import type { BonusDto, ParcelaDto } from "../comum";
import type { HabilidadeEnum } from "../enums";
import { CalculadorEfeito, type EfeitoAtivo } from "./calculador-efeito";
import { CalculadorPassivas } from "./calculador-passivas";
import type { BonusHabilidadesListarDto } from "./habilidades.dtos";
import {
    calcularFraquezas, conferirMutacoes, type Fraquezas, type Mutacao,
} from "./mutacoes";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor as habilidades, para saber o que soma em cada Proteção e Escudo. */
export function listarResistenciaPorItem(
    habilidades: readonly HabilidadeEnum[],
): readonly ParcelaDto[] {
    return new CalculadorPassivas(repetirAtributo(0), { habilidades }).listarResistenciaItens();
}

/** Repassa ao motor as passivas, para saber o que elas somam na ficha. */
export function listarBonusHabilidades(
    { atributos, machucado, ...passivas }: BonusHabilidadesListarDto,
): readonly BonusDto[] {
    return new CalculadorPassivas(atributos, passivas).listarBonus(machucado);
}

/** Repassa ao motor o efeito ligado, para saber o que ele soma na ficha. */
export function listarBonusEfeitoAtivo(ativo: EfeitoAtivo): readonly BonusDto[] {
    return new CalculadorEfeito(ativo).listarBonus();
}

/** Repassa as mutações e o Vigor. */
export function obterFraquezasMutacoes(mutacoes: readonly Mutacao[], vigor: number): Fraquezas {
    return calcularFraquezas(mutacoes, vigor);
}

/** Repassa as mutações escolhidas. */
export function validarMutacoes(mutacoes: readonly Mutacao[]): readonly string[] {
    return conferirMutacoes(mutacoes);
}
