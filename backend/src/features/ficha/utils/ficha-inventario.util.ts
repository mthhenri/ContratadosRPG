import { randomUUID } from "node:crypto";
import type { CampanhaInventarioItemDto } from "@contratados-rpg/shared/dtos/campanha";
import type { FichaJogadorDadosDto } from "@contratados-rpg/shared/dtos/ficha";
import { copyWith } from "../../../core/utils/copy-with.util";

/** Item do inventário da ficha, na forma do contrato. */
type ItemInventarioFicha = FichaJogadorDadosDto["inventario"]["itens"][number];

export function acharItemCampanha(
    itens: readonly CampanhaInventarioItemDto[],
    itemId: string,
): CampanhaInventarioItemDto | null {
    for (const item of itens) {
        if (item.id === itemId) {
            return item;
        }
    }

    return null;
}

/** O inventário de esquadrão sem a quantidade retirada; o item que zera sai da lista. */
export function retirarItemCampanha(
    itens: readonly CampanhaInventarioItemDto[],
    retirado: CampanhaInventarioItemDto,
    quantidade: number,
): CampanhaInventarioItemDto[] {
    const restantes: CampanhaInventarioItemDto[] = [];

    for (const item of itens) {
        if (item.id !== retirado.id) {
            restantes.push(item);
        } else if (quantidade !== retirado.quantidade) {
            const alteracoes = {
                quantidade: item.quantidade - quantidade,
            };

            const reduzido = copyWith(item, alteracoes);

            restantes.push(reduzido);
        }
    }

    return restantes;
}

/** O inventário da ficha sem a quantidade retirada da posição; o item que zera sai da lista. */
export function retirarItemFicha(
    itens: readonly ItemInventarioFicha[],
    indice: number,
    quantidade: number,
): ItemInventarioFicha[] {
    const restantes: ItemInventarioFicha[] = [];

    for (const [posicao, item] of itens.entries()) {
        if (posicao !== indice) {
            restantes.push(item);
        } else if (quantidade !== itens[indice].quantidade) {
            const alteracoes = {
                quantidade: item.quantidade - quantidade,
            };

            const reduzido = copyWith(item, alteracoes);

            restantes.push(reduzido);
        }
    }

    return restantes;
}

export function paraItemFicha(item: CampanhaInventarioItemDto, quantidade: number): ItemInventarioFicha {
    const itemFicha: ItemInventarioFicha = {
        nome: item.nome,
        categoria: item.categoria,
        custo: item.custo,
        peso: item.peso,
        quantidade: quantidade,
        guardada: true,
        descricao: item.descricao,
        dano: item.dano,
        informacao: item.informacao,
        resistencia: item.resistencia,
        bonus: item.bonus,
        modificacoes: item.modificacoes ?? [],
    };

    return itemFicha;
}

export function paraItemCampanha(item: ItemInventarioFicha, quantidade: number): CampanhaInventarioItemDto {
    const itemCampanha: CampanhaInventarioItemDto = {
        id: randomUUID(),
        nome: item.nome,
        categoria: item.categoria,
        custo: item.custo,
        peso: item.peso,
        quantidade: quantidade,
        descricao: item.descricao,
        dano: item.dano,
        informacao: item.informacao,
        resistencia: item.resistencia,
        bonus: item.bonus,
    };

    if (!item.modificacoes.length) {
        return itemCampanha;
    }

    const alteracoes = {
        modificacoes: item.modificacoes,
    };

    const comModificacoes = copyWith(itemCampanha, alteracoes);

    return comModificacoes;
}

export function trocarItensFicha(
    dados: FichaJogadorDadosDto,
    itens: readonly ItemInventarioFicha[],
): FichaJogadorDadosDto {
    const itensNovos = {
        itens: itens,
    };

    const alteracoes = {
        inventario: copyWith(dados.inventario, itensNovos),
    };

    const comItens = copyWith(dados, alteracoes);

    return comItens;
}
