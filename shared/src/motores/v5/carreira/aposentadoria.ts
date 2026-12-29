import { PatenteEnum, type ModuloFragmentoEnum } from "../enums";
import { CalculadorAposentadoria, conferirAposentadoria } from "./calculador-aposentadoria";
import type { AposentadoriaAvaliarDto } from "./carreira.dtos";

export {
    BONUS_AMALDICOADO, DADOS_MEDO_AMALDICOADO, INSTRUTOR_MAXIMO, TREINAMENTO_MAXIMO,
} from "./aposentadoria.dados";
export { calcularBonusAnalista, calcularPrecoComFuncao, obterEfeitoFuncao } from "./funcao-base";
export { calcularDadosLegado, calcularEnergiaBrasas, listarBonusLegado } from "./legados";
export { LEGADOS } from "./legados.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Monta quem se aposenta. O dinheiro não olha a patente, e o resto não olha o Prestígio. */
function criarAposentado(patente: PatenteEnum, prestigio = 0): CalculadorAposentadoria {
    return new CalculadorAposentadoria({ patente, prestigio });
}

/** Repassa ao motor o corpo e a mente, para saber se eles obrigam a parar. */
export function avaliarAposentadoria(
    dto: AposentadoriaAvaliarDto,
): { readonly corpo: boolean; readonly mente: boolean } {
    return conferirAposentadoria(dto);
}

/** Repassa ao motor o Prestígio, para saber o que um funcionário da Base deixa. */
export function calcularDinheiroSucessor(prestigio: number): number {
    return criarAposentado(PatenteEnum.AGENTE, prestigio).calcularDinheiro();
}

/** Repassa ao motor a patente, para saber o nível da função na Base. */
export function calcularNivelFuncao(patente: PatenteEnum): number {
    return criarAposentado(patente).calcularNivelFuncao();
}

/** Repassa ao motor a patente, para saber os pontos que o sucessor ganha. */
export function calcularPontosTreinamento(patente: PatenteEnum): number {
    return criarAposentado(patente).obterPontosTreinamento();
}

/** Repassa ao motor a patente, para saber o Módulo do Fragmento da carne. */
export function obterModuloDaCarne(patente: PatenteEnum): ModuloFragmentoEnum {
    return criarAposentado(patente).obterModuloCarne();
}
