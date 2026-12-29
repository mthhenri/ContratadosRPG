import type { ItemAgenteDto } from "../equipamento";
import { calcularPisoEnergia } from "../saude";
import { CalculadorFragmentos } from "./calculador-fragmentos";
import { ConferidorFragmentos } from "./conferidor-fragmentos";
import type {
    CustoFragmentosCalcularDto, CustoFragmentosDto, FragmentoAgenteDto, FragmentoCarregarDto,
} from "./fragmentos.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um fragmento, para saber quanta Energia máxima ele tira. */
export function calcularCustoFragmento(
    fragmento: Pick<FragmentoAgenteDto, "modulo" | "uso" | "formaNatural">, anomalia = false,
    parForjado = false,
): number {
    return new CalculadorFragmentos({ fragmentos: [], anomalia })
        .calcularCusto(fragmento, parForjado);
}

/** Repassa ao motor os fragmentos, para saber o custo de todos e se cabe a Anomalia Biológica. */
export function calcularCustoFragmentos(
    { energiaSemFragmentos, ...agente }: CustoFragmentosCalcularDto & {
        readonly energiaSemFragmentos: number;
    },
): CustoFragmentosDto {
    const motor = new CalculadorFragmentos(agente);

    return {
        conta: motor.calcularTotal(),
        permiteAnomaliaBiologica: motor.permiteAnomalia(energiaSemFragmentos),
    };
}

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
