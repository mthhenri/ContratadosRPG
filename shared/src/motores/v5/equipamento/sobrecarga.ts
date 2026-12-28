import { CategoriaItemEnum, ModificacaoEnum } from "../enums";
import type {
    ItemAgenteDto, ModificacoesItemDto, ReativacaoCalcularDto, TesteCampoDto,
} from "./equipamento.dtos";
import { ITENS } from "./itens.dados";
import { listarModificacoes } from "./modificacoes";

const M = ModificacaoEnum;
const {
    ARMA_DE_FOGO, CORPO_A_CORPO, ESCUDO, EXOTICO, EXPLOSIVO,
} = CategoriaItemEnum;

/** DT de Intelecto para reativar, com 1, 2 ou 3 empilhamentos. */
const DT_REATIVACAO: readonly number[] = [22, 27, 35];

/** Dão um número em qualquer empilhamento. */
const COM_NUMERO: readonly ModificacaoEnum[] = [
    M.POTENCIA, M.PESADA, M.CALIBRE, M.REFORCADA, M.LETAL, M.BALANCEADA, M.MIRA_LASER,
    M.EMPUNHADURA_SOFISTICADA, M.MIRA_DOT, M.LACERANTE, M.ALCANCE, M.TATICA, M.POTENTE, M.DETONANTE,
    M.ADESIVA, M.AERODINAMICA, M.ESTABILIZADA, M.PERSISTENTE,
];
/** Só dão um número, na DT ou no alcance, do 2º empilhamento em diante. */
const COM_NUMERO_NO_SEGUNDO: readonly ModificacaoEnum[] = [
    M.SANGRAMENTO, M.VENENOSA, M.FERVENTE, M.CAUSTICA, M.ATORDOANTE, M.ATORDOAMENTO, M.ELETRIFICADA,
    M.POSICIONAVEL,
];

/** Se o item é uma arma ou um Explosivo. O escudo só é arma com o Combativo. */
export function podeSobrecarregar({ item, modificacoes }: ItemAgenteDto): boolean {
    const { categoria } = ITENS[item];
    return [ARMA_DE_FOGO, CORPO_A_CORPO, EXOTICO, EXPLOSIVO].includes(categoria)
        || (categoria === ESCUDO && Boolean(modificacoes.COMBATIVO));
}

/** Quantas vezes o número de uma modificação conta: 2 na sobrecarregada, 0 na desativada. */
export function contarVezes(
    { desativada, sobrecarregada }: Pick<ItemAgenteDto, "desativada" | "sobrecarregada">,
    modificacao: ModificacaoEnum,
): 0 | 1 | 2 {
    if (desativada === modificacao) return 0;
    return sobrecarregada === modificacao ? 2 : 1;
}

/** As modificações do item que funcionam agora. */
export function listarModificacoesVigentes(
    { desativada, modificacoes }: Pick<ItemAgenteDto, "desativada" | "modificacoes">,
): ModificacoesItemDto {
    return desativada && modificacoes[desativada]
        ? { ...modificacoes, [desativada]: undefined } : modificacoes;
}

/** A modificação tem um número para dobrar. A Furtiva, a troca de tipo e o Akimbo não têm. */
function temNumero(modificacao: ModificacaoEnum, empilhamentos: number): boolean {
    return COM_NUMERO.includes(modificacao)
        || (empilhamentos > 1 && COM_NUMERO_NO_SEGUNDO.includes(modificacao));
}

/**
 * As modificações que o Sobrecarregar pode escolher num item.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Engenheiro" (Sobrecarregar).
 */
export function listarSobrecarregaveis(item: ItemAgenteDto): readonly ModificacaoEnum[] {
    if (!podeSobrecarregar(item)) return [];
    return listarModificacoes(item.modificacoes)
        .filter(([modificacao, quantos]) =>
            modificacao !== item.desativada && temNumero(modificacao, quantos))
        .map(([modificacao]) => modificacao);
}

/**
 * Teste para reativar a modificação sobrecarregada.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Engenheiro" (Sobrecarregar).
 */
export function calcularReativacao({ item, intelecto }: ReativacaoCalcularDto): TesteCampoDto {
    const empilhamentos = item.desativada ? item.modificacoes[item.desativada] ?? 1 : 1;
    return {
        dt: DT_REATIVACAO[Math.min(empilhamentos, DT_REATIVACAO.length) - 1],
        tentativas: Math.max(0, intelecto),
    };
}
