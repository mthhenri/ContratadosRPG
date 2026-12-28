import { CondicaoEnum, ItemEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import {
  DT_MEDICINA, ENERGETICOS, ITENS_CURA, ITENS_TOMADOS,
} from "@contratados-rpg/shared/motores/v5/recuperacao";

/** Os que tiram uma condição de quem recebe. */
export const TIRA_CONDICAO: Readonly<Partial<Record<ItemEnum, CondicaoEnum>>> = {
  [ItemEnum.COMPRESSOR_DE_FERIDA]: CondicaoEnum.SANGRAMENTO,
  [ItemEnum.KIT_DE_TRATAMENTO]: CondicaoEnum.ENVENENADO,
  [ItemEnum.ADRENALINA]: CondicaoEnum.INCONSCIENTE,
};

/** O item tem um efeito que a ficha sabe aplicar: cura, energia, um tempo ou uma condição. */
export function podeTomar(item: ItemEnum): boolean {
  return item !== ItemEnum.ESTERILIZANTE_MEDICINAL && (item in ITENS_CURA || item in ENERGETICOS
    || item in ITENS_TOMADOS || item in DT_MEDICINA || item === ItemEnum.CONFORTO_PESSOAL);
}

/** A DT de Medicina do item; `null` quando o livro não pede teste. */
export function obterDtItem(item: ItemEnum): number | null {
  return ITENS_CURA[item]?.dt ?? DT_MEDICINA[item] ?? null;
}

/** O nome do item tomado, que pode já ter saído da ficha. */
export function nomearTomado(item: ItemEnum): string {
  return ITENS[item].nome;
}
