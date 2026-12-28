import { ATRIBUTOS, CalculadorAtributos, type Atributos } from "../atributos";
import type { ContaDto } from "../comum";
import type { AtributoCalcularDto } from "./estado.dtos";

/** Repassa ao motor um atributo só, com as lesões e os ajustes dele. */
export function calcularAtributo(
    { atributo, pontos, lesoes, bonus, ajustes }: AtributoCalcularDto,
): ContaDto {
    // O motor pede os dez atributos. Aqui só um é lido.
    const todos = Object.fromEntries(ATRIBUTOS.map((nome) => [nome, pontos])) as Atributos;
    const motor = new CalculadorAtributos({
        pontos: todos, lesoes, modificadores: { bonus, ajustes },
    });

    return motor.calcularValor(atributo);
}
