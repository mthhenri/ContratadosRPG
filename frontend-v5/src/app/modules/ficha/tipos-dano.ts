import { SubtipoDanoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { TipoDanoCompletoDto } from "@contratados-rpg/shared/motores/v5/equipamento";

import { nomearTipoDano } from "@contratados-rpg/shared/motores/v5/ficha";

import type { DanoRolado } from "../../shared/danos-rolados/danos-rolados.component";

const SEM_TIPO = "Sem tipo";
const { CORTE, IMPACTO, PERFURACAO, ...DO_QUIMICO } = SubtipoDanoEnum;
const TIPOS: readonly TipoDanoCompletoDto[] = [
  ...Object.values(TipoDanoEnum).map((tipo) => ({ tipo })),
  ...[CORTE, IMPACTO, PERFURACAO].map((subtipo) => ({ tipo: TipoDanoEnum.FISICO, subtipo })),
  ...Object.values(DO_QUIMICO).map((subtipo) => ({ tipo: TipoDanoEnum.QUIMICO, subtipo })),
];

/** Os tipos de dano num seletor. O valor é o próprio nome. */
export const OPCOES_TIPO_DANO = TIPOS.map(nomearTipoDano)
  .map((nome) => ({ valor: nome, rotulo: nome }));
export const OPCAO_SEM_TIPO = { valor: SEM_TIPO, rotulo: SEM_TIPO };

export function escreverTipoDano(tipo: TipoDanoCompletoDto | null): string {
  return tipo ? nomearTipoDano(tipo) : SEM_TIPO;
}

/**
 * Quanto saiu de cada tipo, na ordem em que apareceu. Vazio quando nenhuma parte tem tipo: aí o
 * total já diz tudo.
 */
export function juntarDanos(
  parcelas: readonly { readonly dano: number; readonly tipo: TipoDanoCompletoDto | null }[],
): readonly DanoRolado[] {
  if (!parcelas.some(({ tipo }) => tipo)) return [];
  const somas = new Map<string, DanoRolado>();
  for (const { dano, tipo } of parcelas) {
    const nome = escreverTipoDano(tipo);
    const total = (somas.get(nome)?.total ?? 0) + dano;
    somas.set(nome, { nome, total, ...(tipo && { codigo: tipo.tipo }) });
  }
  return [...somas.values()].filter(({ total }) => total !== 0);
}

/** O tipo pelo nome; `null` é o dano sem tipo. */
export function lerTipoDano(nome: string): TipoDanoCompletoDto | null {
  return TIPOS.find((tipo) => nomearTipoDano(tipo) === nome) ?? null;
}
