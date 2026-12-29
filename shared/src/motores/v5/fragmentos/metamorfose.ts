import { ModuloFragmentoEnum } from "../enums";
import { LINHA_I, MODULOS, NIVEL_MODULO_ZERO } from "./fragmentos.dados";
import { calcularModuloCriatura } from "./modulos";

// O agente na hora da morte em Anomalia Biológica.
export interface MorteAnomalia {
    readonly nivel: number;
    readonly fragmentosNaCarne: number;

    // Acoplados ou forjados.
    readonly fragmentosEmItens: number;
    readonly amplificadoresNoLimite: boolean;
}

// Quantos fragmentos contam como um motivo para a criatura subir de Módulo.
const FRAGMENTOS_PARA_SUBIR = 3;

/**
 * Módulo da criatura em que o agente se transforma: o do Nível dele, e um a mais por motivo, até o
 * I. Com os três motivos, a partir do Nível 18, é o Zero.
 *
 * Livro: "Metamorfose".
 */
export function calcularModuloMetamorfose(morte: MorteAnomalia): ModuloFragmentoEnum {
    const { amplificadoresNoLimite, fragmentosEmItens, fragmentosNaCarne, nivel } = morte;

    const motivos = [
        fragmentosNaCarne >= FRAGMENTOS_PARA_SUBIR,
        fragmentosEmItens >= FRAGMENTOS_PARA_SUBIR,
        amplificadoresNoLimite,
    ].filter(Boolean).length;

    if (motivos === 3 && nivel >= NIVEL_MODULO_ZERO) return ModuloFragmentoEnum.ZERO;

    const linha = MODULOS.indexOf(calcularModuloCriatura(nivel)) + motivos;

    return MODULOS[Math.min(LINHA_I, linha)];
}
