import type { Atributos } from "../atributos";
import { dividirParaBaixo } from "../comum";
import { AtributoEnum, type ItemEnum } from "../enums";
import { EXPLOSIVOS } from "./armas.dados";
import { listarModificacoes, type ItemAgente } from "./item-agente";

// O que o agente tenta com um teste de Intelecto fora da base, e o conserto no Arsenal.
//
// Livro: "Aplicação em Campo", "Reparo", "Engenheiro" (Sobrecarregar) e "Montar Explosivo".

// Um teste de Intelecto que se pode repetir até o próximo descanso.
export interface TesteCampo {
    readonly dt: number;
    readonly tentativas: number;
}

// Um item e o Intelecto de quem mexe nele.
export interface ConsertoCampo {
    readonly item: ItemAgente;
    readonly intelecto: number;
}

// Uma tentativa de montar um Explosivo com Sucata.
export interface MontagemExplosivo {
    readonly explosivo: ItemEnum;
    readonly resultado: number;
    readonly atributos: Atributos;

    // Habilidade Explosivo Caseiro.
    readonly explosivoCaseiro?: boolean;
}

export interface ResultadoMontagem {
    readonly dt: number;
    readonly sucesso: boolean;

    // Empilhamentos ganhos por passar da DT.
    readonly empilhamentos: number;

    readonly modificacoesDiferentes: number;

    // Quantos D8 o Mestre rola na tabela de defeitos.
    readonly defeitos: number;
}

// Falhar por isto ou mais danifica a modificação.
export const FALHA_GRAVE_CAMPO = 10;

export const DINHEIRO_POR_PESO_REPARO = 50;

// DT do reparo pelo maior empilhamento do item: 0, 1, 2 ou 3.
const DT_REPARO: readonly number[] = [10, 15, 25, 35];

// DT para reativar uma modificação com 1, 2 ou 3 empilhamentos.
const DT_REATIVACAO: readonly number[] = [22, 27, 35];

// Quanto a DT da montagem sobe para quem não tem o Explosivo Caseiro.
const DT_SEM_CASEIRO = 10;

/** Tentativas = Intelecto. De 0 para baixo, o agente não consegue nem tentar. */
function montarTeste(dt: number, intelecto: number): TesteCampo {
    return { dt, tentativas: Math.max(0, intelecto) };
}

/** Aplicar ou remover uma modificação: DT = 10 por empilhamento. */
export function calcularAplicacaoCampo(
    { empilhamento, intelecto }: { readonly empilhamento: number; readonly intelecto: number },
): TesteCampo {
    return montarTeste(empilhamento * 10, intelecto);
}

/** O maior empilhamento entre as modificações do item. */
export function calcularMaiorEmpilhamento({ modificacoes }: ItemAgente): number {
    const empilhamentos = listarModificacoes(modificacoes).map(([, quantos]) => quantos);

    return Math.max(0, ...empilhamentos);
}

/** Consertar com o Kit de Reparo: a DT vem do maior empilhamento do item. */
export function calcularReparoCampo({ item, intelecto }: ConsertoCampo): TesteCampo {
    const maior = Math.min(calcularMaiorEmpilhamento(item), DT_REPARO.length - 1);

    return montarTeste(DT_REPARO[maior], intelecto);
}

/** Reativar a que foi sobrecarregada: a DT vem dos empilhamentos dela. */
export function calcularReativacao({ item, intelecto }: ConsertoCampo): TesteCampo {
    const { desativada, modificacoes } = item;
    const empilhamentos = desativada ? modificacoes[desativada] ?? 1 : 1;

    return montarTeste(
        DT_REATIVACAO[Math.min(empilhamentos, DT_REATIVACAO.length) - 1], intelecto,
    );
}

/** Conserto no Arsenal = peso do item × D$ 50. */
export function calcularCustoReparoBase(peso: number): number {
    // Conta em décimos, para a vírgula do peso não tirar D$ 1 do preço.
    const decimos = Math.round(peso * 10);

    return Math.floor(decimos * DINHEIRO_POR_PESO_REPARO / 10);
}

/**
 * Montar com Sucata: DT do Explosivo + 10 sem o Explosivo Caseiro. Cada 5 pontos acima dão um
 * empilhamento. Na falha, o Mestre rola 1 defeito, e mais 1 a cada 5 pontos abaixo.
 */
export function calcularMontagemExplosivo(
    { explosivo, resultado, atributos, explosivoCaseiro }: MontagemExplosivo,
): ResultadoMontagem {
    const dtMontagem = EXPLOSIVOS[explosivo]?.dtMontagem;

    if (dtMontagem === undefined) throw new RangeError(`${explosivo} não pode ser montado.`);

    const dt = dtMontagem + (explosivoCaseiro ? 0 : DT_SEM_CASEIRO);
    const sucesso = resultado >= dt;
    const degraus = dividirParaBaixo(Math.abs(resultado - dt), 5);

    return {
        dt,
        sucesso,
        empilhamentos: sucesso ? degraus : 0,
        modificacoesDiferentes: Math.max(0, atributos[AtributoEnum.INTELECTO] - 1),
        defeitos: sucesso ? 0 : 1 + degraus,
    };
}
