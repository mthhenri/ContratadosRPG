import type { CondicaoCombatenteDto } from "@contratados-rpg/shared/dtos/encontro";

/** "Sangramento, 2D6, mais 3 turnos". */
export function descreverCondicao(
  { acumulos, faces, nome, rodadasRestantes }: CondicaoCombatenteDto,
): string {
  return [
    nome,
    faces !== undefined && `${acumulos ?? 1}D${faces}`,
    rodadasRestantes !== null
      && (rodadasRestantes === 1 ? "mais 1 turno" : `mais ${rodadasRestantes} turnos`),
  ].filter(Boolean).join(", ");
}
