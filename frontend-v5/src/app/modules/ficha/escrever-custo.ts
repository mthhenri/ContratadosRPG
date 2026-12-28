import type { AtributosDto } from "@contratados-rpg/shared/motores/v5/atributos";
import { HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularCustoHabilidade,
  HABILIDADES,
} from "@contratados-rpg/shared/motores/v5/habilidades";

/** Contas de custo que dependem de algo que só se sabe no uso. */
const CUSTO_DO_LIVRO: Partial<Record<HabilidadeEnum, string>> = {
  [HabilidadeEnum.SEMPRE_PREPARADO]: "Peso × 2 E",
  [HabilidadeEnum.MEMORIA_PERFEITA]: "INT ÷ 2 + 1 E",
};

/** O custo de uma habilidade do livro. Com o agente, já é o dele, com o Fora de Ritmo. */
export function escreverCusto(
  habilidade: HabilidadeEnum,
  agente?: { readonly atributos: AtributosDto; readonly foraDeRitmo: number },
): string {
  if (!agente || habilidade === HabilidadeEnum.SEMPRE_PREPARADO) {
    return CUSTO_DO_LIVRO[habilidade] ?? `${HABILIDADES[habilidade].custo} E`;
  }
  return `${calcularCustoHabilidade({ habilidade, ...agente })} E`;
}
