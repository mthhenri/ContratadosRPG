import { CalculadorNumerosFragmento } from "./calculador-numeros-fragmento";
import type { NumerosFragmentoCalcularDto, NumerosFragmentoDto } from "./ficha.dtos";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um Fragmento, para saber o que a ficha mostra dele. */
export function calcularNumerosFragmento(
    { agente, calculado, fragmento }: NumerosFragmentoCalcularDto,
): NumerosFragmentoDto {
    return new CalculadorNumerosFragmento(agente, calculado).calcular(fragmento);
}
