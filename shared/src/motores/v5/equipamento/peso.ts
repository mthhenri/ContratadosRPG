import {
    dividirParaBaixo, montarConta, normalizarPeso, type ContaDto, type ModificadoresDto,
    type ParcelaDto,
} from "../comum";
import { CategoriaItemEnum, ItemEnum, ModificacaoEnum, NumeroAgenteEnum } from "../enums";
import type {
    ItemAgenteDto, PesoCarregadoCalcularDto, PesoItemCalcularDto,
} from "./equipamento.dtos";
import { ITENS } from "./itens.dados";
import { listarModificacoes } from "./modificacoes";
import { NOME_MODIFICACAO } from "./modificacoes.dados";

const PESO_MODIFICACAO = 0.2;
const PESO_MINIMO_METADE = 0.5;
const PESO_FRAGMENTO = 1;

/** O que cada empilhamento pesa quando a descrição diz outra coisa. */
const PESO_PROPRIO: Readonly<Partial<Record<ModificacaoEnum, number>>> = {
    [ModificacaoEnum.BLINDADA]: 0.5,
    [ModificacaoEnum.PESADA]: 0.5,
    /** Conta no peso dobrado do par. */
    [ModificacaoEnum.AKIMBO]: 0,
    /** Estas aliviam o item no lugar de pesar. */
    [ModificacaoEnum.FURTIVA]: 0,
    [ModificacaoEnum.CAMUFLADA]: 0,
    [ModificacaoEnum.DISFARCADA]: 0,
};

/** Se o item funciona agora: em uso, inteiro e com pelo menos uma unidade. */
export function estaFuncionando({ emUso, quebrado, quantidade }: ItemAgenteDto): boolean {
    return emUso && !quebrado && quantidade > 0;
}

/** Se alguma mochila em uso, ou a habilidade Paiol, corta o peso deste item pela metade. */
function pesaMetade({ item: { item }, itens, paiol }: PesoItemCalcularDto): boolean {
    const { categoria, peso } = ITENS[item];
    /** O Paiol vale para todo explosivo, menos o Míssil (autor, 28/12/2026). */
    if (paiol && categoria === CategoriaItemEnum.EXPLOSIVO && item !== ItemEnum.MISSIL) return true;
    if (peso < 1) return false;
    const compartimento = categoria === CategoriaItemEnum.MEDICINAL
        ? ModificacaoEnum.COMPARTIMENTO_MEDICO
        : categoria === CategoriaItemEnum.OPERACIONAL
            ? ModificacaoEnum.COMPARTIMENTO_OPERACIONAL : null;
    /** Cada Compartimento vale para um item só: o primeiro escolhido da categoria dele. */
    return compartimento !== null && itens.some((mochila) => estaFuncionando(mochila)
        && Boolean(mochila.modificacoes[compartimento])
        && mochila.alvos?.find((alvo) => ITENS[alvo].categoria === categoria) === item);
}

/**
 * Peso de uma unidade. A ordem: base da loja, par, metade, o que alivia (mínimo 1, sem nunca
 * aumentar o peso) e, por cima, as modificações. O armazenamento em uso não pesa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Custo, Peso e Aplicação em Campo", "Akimbo",
 * "Armazenamento" e as modificações Furtiva, Camuflada, Disfarçada, Blindada e Pesada.
 */
export function calcularPesoItem(dto: PesoItemCalcularDto): ContaDto {
    const { item, modificacoes, emUso } = dto.item;
    const { nome, peso: base, categoria } = ITENS[item];
    const parcelas: ParcelaDto[] = [{ origem: nome, valor: base }];
    if (emUso && categoria === CategoriaItemEnum.ARMAZENAMENTO) {
        return { total: 0, parcelas: [...parcelas, { origem: "Em uso", valor: -base }] };
    }

    let peso = base;
    const mudar = (origem: string, novo: number): void => {
        if (novo !== peso) parcelas.push({ origem, valor: normalizarPeso(novo - peso) });
        peso = novo;
    };
    if (modificacoes.AKIMBO) mudar("Akimbo", peso * 2);
    if (pesaMetade(dto)) {
        mudar("Metade do peso", Math.max(PESO_MINIMO_METADE, dividirParaBaixo(peso, 2)));
    }
    const alivios: readonly (readonly [ModificacaoEnum, number])[] = [
        [ModificacaoEnum.CAMUFLADA, modificacoes.CAMUFLADA ?? 0],
        [ModificacaoEnum.DISFARCADA, modificacoes.DISFARCADA ?? 0],
        [ModificacaoEnum.FURTIVA, modificacoes.FURTIVA ? 1 : 0],
    ];
    for (const [modificacao, quanto] of alivios) {
        mudar(NOME_MODIFICACAO[modificacao], Math.min(peso, Math.max(1, peso - quanto)));
    }
    for (const [modificacao, empilhamentos] of listarModificacoes(modificacoes)) {
        const cada = PESO_PROPRIO[modificacao] ?? PESO_MODIFICACAO;
        mudar(NOME_MODIFICACAO[modificacao], normalizarPeso(peso + empilhamentos * cada));
    }
    return { total: normalizarPeso(peso), parcelas };
}

/**
 * Peso que o agente carrega: os itens fora da Pochete e os fragmentos soltos. A Pochete só tira
 * peso em uso e inteira.
 */
export function calcularPesoCarregado(dto: PesoCarregadoCalcularDto): number {
    const temPochete = dto.itens.some((item) =>
        item.item === ItemEnum.POCHETE && estaFuncionando(item));
    const dosItens = dto.itens.reduce((total, item) => {
        const guardados = temPochete ? item.naPochete ?? 0 : 0;
        const quantidade = Math.max(0, item.quantidade - guardados);
        const { total: peso } = calcularPesoItem({ item, itens: dto.itens, paiol: dto.paiol });
        return total + quantidade * peso;
    }, 0);
    return normalizarPeso(dosItens + (dto.fragmentosSoltos ?? 0) * PESO_FRAGMENTO);
}

/**
 * Inventário máximo = Força × 5, mais a mochila. Força 0 dá 3, e negativa, 0.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Inventário".
 */
export function calcularInventarioMaximo(
    dto: ModificadoresDto & { readonly forca: number },
): ContaDto {
    const valor = dto.forca > 0 ? dto.forca * 5 : dto.forca === 0 ? 3 : 0;
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.INVENTARIO },
        base: [{ origem: "Força", valor }],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/** Lotado não é Sobrecarregado; passar por 0,1 já é. */
export function estaSobrecarregado(peso: number, inventarioMaximo: number): boolean {
    return normalizarPeso(peso) > normalizarPeso(inventarioMaximo);
}
