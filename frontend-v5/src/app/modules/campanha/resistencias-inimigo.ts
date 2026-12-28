import type { EncontroAvulsoResistenciasDto } from "@contratados-rpg/shared/dtos/encontro";
import {
  calcularDanoRecebido, nomearContraTipo, NOME_TIPO_DANO, type DanoRecebidoCalcularDto,
  type DanoRecebidoDto,
} from "@contratados-rpg/shared/motores/v5/defesa";
import { TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";

export type ResistenciasInimigo = EncontroAvulsoResistenciasDto;

export const SEM_RESISTENCIAS: ResistenciasInimigo = { dano: 0, tipos: {} };
const TIPOS = Object.values(TipoDanoEnum);

/** Um número da lista de resistências de um inimigo. Sem `tipo`, é a resistência a dano. */
export interface CampoResistencia {
  readonly tipo?: TipoDanoEnum;
  readonly nome: string;
}

const DANO: CampoResistencia = { nome: "Resistência a dano" };

export function listarCamposResistencia(
  tipos: readonly TipoDanoEnum[] = TIPOS,
): readonly CampoResistencia[] {
  return [DANO, ...tipos.map((tipo) => ({ tipo, nome: nomearContraTipo("Resistência", tipo) }))];
}

export function lerResistencia(
  { dano, tipos }: ResistenciasInimigo, tipo?: TipoDanoEnum,
): number {
  return tipo ? tipos[tipo] ?? 0 : dano;
}

export function mudarResistencia(
  resistencias: ResistenciasInimigo, valor: number, tipo?: TipoDanoEnum,
): ResistenciasInimigo {
  return tipo
    ? { ...resistencias, tipos: { ...resistencias.tipos, [tipo]: valor } }
    : { ...resistencias, dano: valor };
}

/** O dano que passa num inimigo. O número do tipo abaixo de zero é a Fraqueza dele. */
export function calcularDanoNoInimigo(
  { dano, tipos }: ResistenciasInimigo,
  golpe: Pick<DanoRecebidoCalcularDto, "metades" | "partes" | "resistenciaIgnorada">,
): DanoRecebidoDto {
  const separar = (sinal: 1 | -1) => Object.fromEntries(
    Object.entries(tipos).map(([tipo, valor]) => [tipo, Math.max(0, valor * sinal)]),
  );
  return calcularDanoRecebido({
    ...golpe, resistenciaDano: dano, resistencias: separar(1), fraquezas: separar(-1),
  });
}

/** "Resiste: dano 3, Físico 2. Fraqueza: Químico 5." Vazio em quem não tem nenhuma. */
export function descreverResistencias(resistencias: ResistenciasInimigo | undefined): string {
  if (!resistencias) return "";
  const escolher = (vale: (valor: number) => boolean) => TIPOS
    .filter((tipo) => vale(lerResistencia(resistencias, tipo)))
    .map((tipo) => `${NOME_TIPO_DANO[tipo]} ${Math.abs(lerResistencia(resistencias, tipo))}`);
  const resiste = [
    ...(resistencias.dano > 0 ? [`dano ${resistencias.dano}`] : []),
    ...escolher((valor) => valor > 0),
  ];
  const fraqueza = escolher((valor) => valor < 0);
  return [
    resiste.length > 0 && `Resiste: ${resiste.join(", ")}.`,
    fraqueza.length > 0 && `Fraqueza: ${fraqueza.join(", ")}.`,
  ].filter(Boolean).join(" ");
}
