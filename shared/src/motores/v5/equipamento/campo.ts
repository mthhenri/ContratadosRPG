import { dividirParaBaixo } from "../comum";
import type {
    AplicacaoCampoCalcularDto, ItemAgenteDto, MontagemExplosivoCalcularDto, MontagemExplosivoDto,
    ReparoCampoCalcularDto, TesteCampoDto,
} from "./equipamento.dtos";
import { EXPLOSIVOS } from "./armas.dados";
import { listarModificacoes } from "./modificacoes";

/** DT do Reparo em campo pelo maior empilhamento do item: 0, 1, 2 ou 3. */
const DT_REPARO: readonly number[] = [10, 15, 25, 35];
const DT_SEM_EXPLOSIVO_CASEIRO = 10;
/** Falhar por isto ou mais danifica a modificação. */
export const FALHA_GRAVE_CAMPO = 10;
export const DINHEIRO_POR_PESO_REPARO = 50;

/**
 * Aplicar ou remover uma modificação em campo: DT 10, 20 ou 30, até Intelecto vezes por descanso.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Aplicação em Campo".
 */
export function calcularAplicacaoCampo(dto: AplicacaoCampoCalcularDto): TesteCampoDto {
    return { dt: dto.empilhamento * 10, tentativas: Math.max(0, dto.intelecto) };
}

/** Reparo com o Kit. Fonte: docs/core/sistema-v5.0.0.md — "Reparo". */
export function calcularReparoCampo({ item, intelecto }: ReparoCampoCalcularDto): TesteCampoDto {
    const maior = calcularMaiorEmpilhamento(item);
    return { dt: DT_REPARO[Math.min(maior, 3)], tentativas: Math.max(0, intelecto) };
}

/** Maior empilhamento entre as modificações do item. */
export function calcularMaiorEmpilhamento({ modificacoes }: ItemAgenteDto): number {
    return Math.max(
        0, ...listarModificacoes(modificacoes).map(([, empilhamentos]) => empilhamentos),
    );
}

/** Conserto no Arsenal: o peso do item × D$ 50. */
export function calcularCustoReparoBase(peso: number): number {
    return Math.floor(Math.round(peso * 10) * DINHEIRO_POR_PESO_REPARO / 10);
}

/**
 * Resultado de montar um explosivo com Sucata. No sucesso, cada 5 pontos acima da DT dão um
 * empilhamento; na falha, o Mestre rola 1 defeito, e mais 1 a cada 5 pontos abaixo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Montar Explosivo".
 */
export function calcularMontagemExplosivo(
    { explosivo, resultado, atributos, explosivoCaseiro }: MontagemExplosivoCalcularDto,
): MontagemExplosivoDto {
    const dtMontagem = EXPLOSIVOS[explosivo]?.dtMontagem;
    if (dtMontagem === undefined) throw new RangeError(`${explosivo} não pode ser montado.`);
    const dt = dtMontagem + (explosivoCaseiro ? 0 : DT_SEM_EXPLOSIVO_CASEIRO);
    const sucesso = resultado >= dt;
    const degraus = dividirParaBaixo(Math.abs(resultado - dt), 5);
    return {
        dt,
        sucesso,
        empilhamentos: sucesso ? degraus : 0,
        modificacoesDiferentes: Math.max(0, atributos.INTELECTO - 1),
        defeitos: sucesso ? 0 : 1 + degraus,
    };
}
