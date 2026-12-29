import { calcularBonusInicial, CalculadorNovoAgente } from "./calculador-novo-agente";
import type { BonusMonetarioCalcularDto, PrestigioNovoAgenteCalcularDto } from "./carreira.dtos";

export { calcularDinheiroInicial, obterDegrauHeranca } from "./calculador-novo-agente";
export { DADOS_DINHEIRO_INICIAL, DEGRAUS_HERANCA } from "./novo-agente.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor os níveis do esquadrão, para saber o do novo agente. */
export function calcularNivelNovoAgente(niveis: readonly number[]): number {
    return new CalculadorNovoAgente({ niveis, prestigios: [] }).calcularNivel();
}

/** Repassa ao motor os Prestígios do esquadrão, para saber o do novo agente. */
export function calcularPrestigioNovoAgente(
    { ehExperimento, prestigios, situacao }: PrestigioNovoAgenteCalcularDto,
): number {
    return new CalculadorNovoAgente({ niveis: [], prestigios })
        .calcularPrestigio(situacao, ehExperimento);
}

/** Repassa ao motor o Nível e o Prestígio, para saber o bônus de quem começa acima do 0. */
export function calcularBonusMonetario({ nivel, prestigio }: BonusMonetarioCalcularDto): number {
    return calcularBonusInicial(nivel, prestigio);
}
