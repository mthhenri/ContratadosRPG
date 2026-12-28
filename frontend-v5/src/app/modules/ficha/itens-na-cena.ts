import { CategoriaItemEnum, HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  ITENS, listarModificacoesAceitas, listarSobrecarregaveis, type ItemAgenteDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";

const { MODIFICACAO_IMPROVISADA, REFORCO, SOBRECARREGAR } = HabilidadeEnum;

/** As habilidades que mudam um item até o fim da cena. */
export const HABILIDADES_NA_CENA = [SOBRECARREGAR, REFORCO, MODIFICACAO_IMPROVISADA] as const;
export type HabilidadeNaCena = (typeof HABILIDADES_NA_CENA)[number];

/** A habilidade muda este item. */
export function cabeNaCena(habilidade: HabilidadeNaCena, item: ItemAgenteDto): boolean {
  if (habilidade === SOBRECARREGAR) return listarSobrecarregaveis(item).length > 0;
  const { categoria } = ITENS[item.item];
  if (habilidade === REFORCO) {
    return categoria !== CategoriaItemEnum.MEDICINAL && categoria !== CategoriaItemEnum.MUNICAO;
  }
  return Object.keys(listarModificacoesAceitas(item.item, item.modificacoes)).length > 0;
}
