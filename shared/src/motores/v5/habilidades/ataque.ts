import {
    CalculadorEfeitosAtaque, type EfeitosAtaque, type EntradaEfeitosAtaque,
} from "./calculador-efeitos-ataque";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o ataque e a situação, para saber o que as habilidades mudam nele. */
export function calcularEfeitosAtaque(entrada: EntradaEfeitosAtaque): EfeitosAtaque {
    return new CalculadorEfeitosAtaque(entrada).calcular();
}
