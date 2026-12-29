import { obterOrdemPatente } from "../carreira/patentes";
import { dividirParaBaixo } from "../comum";
import { ModuloFragmentoEnum, type PatenteEnum } from "../enums";
import {
    LINHA_I, LINHA_III, MERCADO_FRAGMENTO, MODULOS, NIVEL_MODULO_ZERO,
} from "./fragmentos.dados";

// O teste de quem tira o fragmento do corpo de uma criatura.
export interface TesteExtracao {
    readonly nivelCriatura: number;
    readonly resultado: number;
    readonly critico?: boolean;
}

// O Módulo de um fragmento: de onde ele vem, quantos moldes tem e quem pode comprá-lo.
//
// Livro: "Módulos", "Extração" e "Fragmentos", "Compra e Venda".

/** "Módulo VII" ou "Módulo Zero". */
export function nomearModulo(modulo: ModuloFragmentoEnum): string {
    return `Módulo ${modulo === ModuloFragmentoEnum.ZERO ? "Zero" : modulo}`;
}

/** Um Módulo a cada 3 Níveis da criatura: o VII do 0 ao 2 e o I do 18 em diante. */
export function calcularModuloCriatura(nivelCriatura: number): ModuloFragmentoEnum {
    const linha = dividirParaBaixo(nivelCriatura, 3);

    return MODULOS[Math.min(LINHA_I, Math.max(0, linha))];
}

/** Só uma criatura Apocalíptica de Nível 18 ou mais deixa o Módulo Zero, e sem teste. */
export function deixaModuloZero(nivelCriatura: number, apocaliptica: boolean): boolean {
    return apocaliptica && nivelCriatura >= NIVEL_MODULO_ZERO;
}

/**
 * Módulo que sai do teste contra a DT 15 + Nível da criatura. Vazio quando o fragmento é destruído.
 */
export function extrairFragmento(teste: TesteExtracao): ModuloFragmentoEnum | null {
    const { critico, nivelCriatura, resultado } = teste;

    const linha = MODULOS.indexOf(calcularModuloCriatura(nivelCriatura));
    const folga = resultado - (15 + nivelCriatura);

    // Passar por 10 ou mais dá um Módulo melhor; falhar, um pior; falhar por 10 ou mais, nenhum.
    if (critico || folga >= 10) return MODULOS[Math.min(LINHA_I, linha + 1)];
    if (folga >= 0) return MODULOS[linha];
    if (folga > -10) return MODULOS[Math.max(0, linha - 1)];

    return null;
}

/** Um molde até o Módulo IV e dois do III em diante. */
export function contarMoldes(modulo: ModuloFragmentoEnum): number {
    return MODULOS.indexOf(modulo) >= LINHA_III ? 2 : 1;
}

/** Se a patente pode comprar o Módulo no LDA. Vender não tem patente mínima. */
export function podeComprarFragmento(modulo: ModuloFragmentoEnum, patente: PatenteEnum): boolean {
    const mercado = MERCADO_FRAGMENTO[modulo];

    if (!mercado) return false;

    return obterOrdemPatente(patente) >= obterOrdemPatente(mercado.patenteMinima);
}
