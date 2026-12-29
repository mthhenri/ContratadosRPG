import type { ItemAgenteDto } from "../equipamento";
import { calcularPisoEnergia } from "../saude";
import { CalculadorFragmentos } from "./calculador-fragmentos";
import { ConferidorFragmentos } from "./conferidor-fragmentos";
import type { FragmentoAgenteDto, FragmentoCarregarDto } from "./fragmentos.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os fragmentos e o novo, para saber se ele cabe. */
export function podeCarregarFragmento(
    { novo, nivel, energiaSemFragmentos, ...agente }: FragmentoCarregarDto,
): boolean {
    return new CalculadorFragmentos(agente).podeCarregar(novo, {
        semFragmentos: energiaSemFragmentos, piso: calcularPisoEnergia(nivel),
    });
}

/** Repassa ao motor os fragmentos e os itens, para saber o que está fora da regra. */
export function validarFragmentos(
    fragmentos: readonly FragmentoAgenteDto[], itens: readonly ItemAgenteDto[],
): readonly string[] {
    return new ConferidorFragmentos(fragmentos, itens).listarProblemas();
}
