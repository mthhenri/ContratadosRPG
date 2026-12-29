import { ATRIBUTOS } from "./atributos.dados";
import type {
    AtributosCriacaoValidarDto, AtributosNivelValidarDto, PontosAtributoContarDto,
    PontosAtributoDto,
} from "./atributos.dtos";
import { CalculadorAtributos, type Atributos } from "./calculador-atributos";
import { ConferidorAtributos } from "./conferidor-atributos";

/** Põe o mesmo valor nos dez atributos, para os repasses de contas que só leem um ou nenhum. */
export function repetirAtributo(valor: number): Atributos {
    return Object.fromEntries(ATRIBUTOS.map((nome) => [nome, valor])) as Atributos;
}

// Daqui para baixo, as funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um atributo já calculado, fora da ficha. */
export function converterAtributoEmDados(atributo: number): number {
    const pontos = repetirAtributo(atributo);

    return new CalculadorAtributos({ pontos, lesoes: [] }).calcularDados(ATRIBUTOS[0]);
}

/** Repassa ao motor a distribuição da criação. */
export function validarAtributosCriacao(
    { atributos, bonus, pontosExtras }: AtributosCriacaoValidarDto,
): readonly string[] {
    return new ConferidorAtributos(atributos)
        .conferirCriacao({ classe: bonus.length, herdados: pontosExtras });
}

/** Repassa ao motor os pontos gastos depois da criação. */
export function validarAtributosNivel(
    { atributos, ...niveis }: AtributosNivelValidarDto,
): readonly string[] {
    return new ConferidorAtributos(atributos).conferirNiveis(niveis);
}

/** Repassa ao motor os pontos que o agente distribuiu e os que ele tem. */
export function contarPontosAtributo(dto: PontosAtributoContarDto): PontosAtributoDto {
    const motor = new CalculadorAtributos({ pontos: dto.atributos, lesoes: [] });

    return {
        usados: motor.contarPontosUsados(),
        previstos: motor.calcularPontosDisponiveis({
            nivel: dto.nivel,
            classe: dto.bonusCriacao,
            treinamento: dto.herdados.treinamento,
            instrutor: dto.herdados.instrutor,
            temMaestria: dto.temMaestria,
        }),
        acimaDoTeto: motor.listarAcimaTeto(),
    };
}
