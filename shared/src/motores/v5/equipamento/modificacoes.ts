import { obterPatente } from "../carreira";
import { montarContaLivre, type ContaDto, type ParcelaDto } from "../comum";
import { CategoriaItemEnum, ItemEnum, ModificacaoEnum } from "../enums";
import { ARMAS } from "./armas.dados";
import type { ItemAgenteDto, ItemValidarDto, ModificacoesItemDto } from "./equipamento.dtos";
import { ITENS } from "./itens.dados";
import {
    MODIFICACOES, NOME_MODIFICACAO, type ModificacoesCategoriaDto,
} from "./modificacoes.dados";

const {
    CORPO_A_CORPO, ARMA_DE_FOGO, MUNICAO, EXPLOSIVO, PROTECAO, ESCUDO, EXOTICO, ARMAZENAMENTO,
} = CategoriaItemEnum;

/** Itens de uma mão que podem virar um par. */
const ACEITAM_AKIMBO: readonly ItemEnum[] = [
    ItemEnum.ARMA_LEVE, ItemEnum.ARMA_MEDIANA, ItemEnum.PISTOLA, ItemEnum.SUBMETRALHADORA,
    ItemEnum.ESCUDO_LEVE, ItemEnum.ESCUDO_MEDIO,
];

/** Lista própria de um item, no lugar da lista da categoria. */
const LISTA_PROPRIA: Readonly<Partial<Record<ItemEnum, readonly ModificacaoEnum[]>>> = {
    [ItemEnum.BAZUCA]: [
        ModificacaoEnum.MIRA_LASER, ModificacaoEnum.MIRA_DOT, ModificacaoEnum.ALCANCE,
        ModificacaoEnum.TATICA,
    ],
    [ItemEnum.POCHETE]: [ModificacaoEnum.BOLSO_TATICO],
    [ItemEnum.SUCATA_DE_EXPLOSIVOS]: [],
    /** [ABERTO] O livro diz "lista restrita" sem dizer qual. */
    [ItemEnum.GASOLINA]: [
        ModificacaoEnum.INCENDIARIA, ModificacaoEnum.PERFURANTE, ModificacaoEnum.SELANTE,
        ModificacaoEnum.SUPRESSORA, ModificacaoEnum.TOXICA,
    ],
};

/** Preço de uma modificação pela categoria do item. */
const PRECO_MODIFICACAO: Readonly<Partial<Record<CategoriaItemEnum, number>>> = {
    [CORPO_A_CORPO]: 500, [ARMA_DE_FOGO]: 500, [EXOTICO]: 500, [PROTECAO]: 500, [ESCUDO]: 500,
    [ARMAZENAMENTO]: 300, [EXPLOSIVO]: 250, [MUNICAO]: 100,
};

/** Percorre as modificações de um item, com os empilhamentos. */
export function listarModificacoes(
    modificacoes: ModificacoesItemDto,
): readonly (readonly [ModificacaoEnum, number])[] {
    return (Object.entries(modificacoes) as [ModificacaoEnum, number][])
        .filter(([, empilhamentos]) => empilhamentos > 0);
}

/** Vagas ocupadas: cada empilhamento é uma vaga. */
export function contarVagas(modificacoes: ModificacoesItemDto): number {
    return listarModificacoes(modificacoes)
        .reduce((total, [, empilhamentos]) => total + empilhamentos, 0);
}

function escolher(
    lista: ModificacoesCategoriaDto, aceita: (modificacao: ModificacaoEnum) => boolean,
): ModificacoesCategoriaDto {
    return Object.fromEntries(
        Object.entries(lista).filter(([modificacao]) => aceita(modificacao as ModificacaoEnum)),
    );
}

/**
 * Modificações que um item aceita agora. A exótica só abre a lista da categoria de referência com a
 * Faz Parte, e o escudo só recebe as de corpo a corpo com o Combativo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Modificações", "Akimbo", "Escudos" e "Exóticos".
 */
export function listarModificacoesAceitas(
    item: ItemEnum, modificacoes: ModificacoesItemDto = {},
): ModificacoesCategoriaDto {
    const { categoria } = ITENS[item];
    const propria = LISTA_PROPRIA[item];
    if (propria) {
        const origem = item === ItemEnum.BAZUCA ? ARMA_DE_FOGO : categoria;
        return escolher(MODIFICACOES[origem], (modificacao) => propria.includes(modificacao));
    }
    if (item === ItemEnum.ACESSORIO_DE_COMBATE) {
        return escolher(MODIFICACOES[categoria], (modificacao) =>
            modificacao !== ModificacaoEnum.LETAL && modificacao !== ModificacaoEnum.AKIMBO);
    }
    const listas = [MODIFICACOES[categoria]];
    if (categoria === EXOTICO && modificacoes.FAZ_PARTE) {
        listas.unshift(MODIFICACOES[ARMAS[item]!.referencia]);
    }
    if (categoria === ESCUDO && modificacoes.COMBATIVO) {
        listas.unshift(MODIFICACOES[CORPO_A_CORPO]);
    }
    const juntas = Object.assign({}, ...listas) as ModificacoesCategoriaDto;
    return escolher(juntas, (modificacao) =>
        modificacao !== ModificacaoEnum.AKIMBO || ACEITAM_AKIMBO.includes(item));
}

/**
 * Confere as modificações de um item contra as listas, os bloqueios e a patente. Devolve os
 * problemas em texto. Item de herança só confere a lista: ele fica fora dos limites da patente.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Patentes e Limite de Modificações" e "Restrições entre
 * Modificações".
 */
export function validarItem({ item, patente }: ItemValidarDto): readonly string[] {
    const { nome } = ITENS[item.item];
    if (item.heranca) return [];
    const aceitas = listarModificacoesAceitas(item.item, item.modificacoes);
    const { empilhamentos: teto, vagas, nome: nomePatente } = obterPatente(patente);
    const problemas: string[] = [];
    const lista = listarModificacoes(item.modificacoes);
    lista.forEach(([modificacao, empilhamentos], indice) => {
        const titulo = NOME_MODIFICACAO[modificacao];
        const definicao = aceitas[modificacao];
        if (!definicao) {
            problemas.push(`${nome} não aceita ${titulo}.`);
            return;
        }
        if (empilhamentos < definicao.inicial || empilhamentos > definicao.maximo) {
            problemas.push(`${titulo} vai de ${definicao.inicial} a ${definicao.maximo}.`);
        } else if (empilhamentos > teto) {
            problemas.push(`${nomePatente} usa até ${teto} de ${titulo}.`);
        }
        for (const [outra] of lista.slice(indice + 1)) {
            const nosDoisLados = [
                ...definicao.bloqueia.filter((bloqueada) => bloqueada === outra),
                ...(aceitas[outra]?.bloqueia ?? []).filter((bloqueada) =>
                    bloqueada === modificacao),
            ];
            if (nosDoisLados.length > 0) {
                problemas.push(`${titulo} bloqueia ${NOME_MODIFICACAO[outra]}.`);
            }
        }
    });
    const ocupadas = contarVagas(item.modificacoes);
    if (ocupadas > vagas) problemas.push(`${nome} usa ${ocupadas} vagas de ${vagas}.`);
    return problemas;
}

/**
 * Preço de uma unidade: o item e as modificações. Quem já começa com 2 empilhamentos paga uma vez
 * por eles. O Akimbo custa o preço do próprio item e encarece as outras em 50%; no Forjado, o item
 * sai de graça e as modificações custam o dobro.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Custo, Peso e Aplicação em Campo", "Akimbo" e "Usos".
 */
export function calcularPrecoItem(
    { item, modificacoes, forjado }: Pick<ItemAgenteDto, "item" | "modificacoes" | "forjado">,
): ContaDto {
    const { nome, custo, categoria } = ITENS[item];
    const par = Boolean(modificacoes.AKIMBO);
    const aceitas = listarModificacoesAceitas(item, modificacoes);
    const parcelas: ParcelaDto[] = [{ origem: nome, valor: forjado ? 0 : custo }];
    /** [ABERTO] No Forjado, o Akimbo é uma modificação como as outras: paga o dobro. */
    if (par) parcelas.push({ origem: "Akimbo", valor: custo * (forjado ? 2 : 1) });
    const preco = (PRECO_MODIFICACAO[categoria] ?? 0) * (par ? 1.5 : 1) * (forjado ? 2 : 1);
    for (const [modificacao, empilhamentos] of listarModificacoes(modificacoes)) {
        if (modificacao === ModificacaoEnum.AKIMBO) continue;
        const compras = empilhamentos - (aceitas[modificacao]?.inicial ?? 1) + 1;
        parcelas.push({ origem: NOME_MODIFICACAO[modificacao], valor: compras * preco });
    }
    return montarContaLivre(parcelas);
}

/** A Fundação compra um item da loja pela metade do preço. */
export function calcularVendaItem(preco: number): number {
    return Math.floor(preco / 2);
}
