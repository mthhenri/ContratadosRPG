import type { ItemAgenteDto } from "../equipamento";
import type { ItemEnum } from "../enums";

/** Item para teste: 1 unidade em uso, sem modificação, no que não for informado. */
export function criarItem(item: ItemEnum, parcial: Partial<ItemAgenteDto> = {}): ItemAgenteDto {
    return { id: item, item, quantidade: 1, modificacoes: {}, emUso: true, ...parcial };
}
