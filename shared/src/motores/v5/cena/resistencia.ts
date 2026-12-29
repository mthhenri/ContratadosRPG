import { CalculadorResistencia } from "./calculador-resistencia";
import type { RodadaResistenciaFechadaDto, RodadaResistenciaFecharDto } from "./cena.dtos";

export {
    CUSTO_FORCAR, lerTesteResistencia, podeForcar, type ResultadoResistencia,
} from "./calculador-resistencia";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor uma rodada que está acabando. */
export function fecharRodadaResistencia(
    { objetivo, prazo, ...rodada }: RodadaResistenciaFecharDto,
): RodadaResistenciaFechadaDto {
    return new CalculadorResistencia({ objetivo, prazo }).fecharRodada(rodada);
}
