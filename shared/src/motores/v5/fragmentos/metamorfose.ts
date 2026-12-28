import { ModuloFragmentoEnum, NivelAmeacaEnum } from "../enums";
import { MODULOS } from "./fragmentos.dados";
import { calcularModuloCriatura } from "./modulos";
import type { MetamorfoseCalcularDto } from "./fragmentos.dtos";

/** Quantos fragmentos contam como um motivo para a criatura subir de Módulo. */
const FRAGMENTOS_PARA_SUBIR = 3;
const NIVEL_MODULO_ZERO = 18;

/** Fonte: docs/core/sistema-v5.0.0.md — "Metamorfose". */
export const AMEACA_POR_MODULO: Readonly<Record<ModuloFragmentoEnum, NivelAmeacaEnum>> = {
    [ModuloFragmentoEnum.VII]: NivelAmeacaEnum.BAIXA,
    [ModuloFragmentoEnum.VI]: NivelAmeacaEnum.BAIXA,
    [ModuloFragmentoEnum.V]: NivelAmeacaEnum.MEDIA,
    [ModuloFragmentoEnum.IV]: NivelAmeacaEnum.ALTA,
    [ModuloFragmentoEnum.III]: NivelAmeacaEnum.ALTA,
    [ModuloFragmentoEnum.II]: NivelAmeacaEnum.EXTREMA,
    [ModuloFragmentoEnum.I]: NivelAmeacaEnum.CATASTROFICA,
    [ModuloFragmentoEnum.ZERO]: NivelAmeacaEnum.APOCALIPTICA,
};

/**
 * Módulo da criatura em que um agente se transforma ao morrer em Anomalia Biológica: o do Nível
 * dele, e um a mais por motivo, até o I. Com os três motivos, a partir do Nível 18, é o Zero.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Metamorfose".
 */
export function calcularModuloMetamorfose(dto: MetamorfoseCalcularDto): ModuloFragmentoEnum {
    const motivos = [
        dto.fragmentosNaCarne >= FRAGMENTOS_PARA_SUBIR,
        dto.fragmentosEmItens >= FRAGMENTOS_PARA_SUBIR,
        dto.amplificadoresNoLimite,
    ].filter(Boolean).length;
    if (motivos === 3 && dto.nivel >= NIVEL_MODULO_ZERO) return ModuloFragmentoEnum.ZERO;
    const indice = MODULOS.indexOf(calcularModuloCriatura(dto.nivel)) + motivos;
    return MODULOS[Math.min(MODULOS.indexOf(ModuloFragmentoEnum.I), indice)];
}
