import { repetirAtributo } from "../atributos";
import { BaseAgente } from "../comum";
import { CalculadorDescanso, calcularMultiplicadores } from "./calculador-descanso";
import type {
    DescansoMultiplicadoresCalcularDto, MultiplicadoresDescansoDto, UnidadesDescansoCalcularDto,
    UnidadesDescansoDto,
} from "./recuperacao.dtos";

export { calcularPrecoRefeitorio, calcularRecuperacao } from "./calculador-descanso";
export {
    DESCANSO_NA_BASE, DESCANSOS, ENERGETICOS, ENERGETICOS_POR_DIA, REFEICOES,
} from "./descanso.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o agente, para saber quanto vale cada 1× de descanso. */
export function calcularUnidadesDescanso(
    { ajustes, bonus, nivel, vigor }: UnidadesDescansoCalcularDto,
): UnidadesDescansoDto {
    const agente = new BaseAgente(nivel, repetirAtributo(vigor), { bonus, ajustes });

    return new CalculadorDescanso(agente).calcularUnidades();
}

/** Repassa ao motor como o agente descansou. */
export function calcularMultiplicadoresDescanso(
    dto: DescansoMultiplicadoresCalcularDto,
): MultiplicadoresDescansoDto {
    return calcularMultiplicadores(dto);
}
