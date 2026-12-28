import { adicionarLesao, type LesaoDto } from "@contratados-rpg/shared/motores/v5/estado";
import type { MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";

const PARTE = "estado.lesoes";

/** Põe uma lesão. A do mesmo grau, no mesmo atributo, se junta à nova e sai. */
export function listarMudancasLesao(
  antes: readonly LesaoDto[], nova: Pick<LesaoDto, "atributo" | "grau">,
): readonly MudancaDto[] {
  const id = crypto.randomUUID();
  const depois = adicionarLesao(antes, { id, ...nova });
  const elemento = depois.find((lesao) => lesao.id === id);
  if (!elemento) return [];
  return [
    ...antes.filter((lesao) => !depois.includes(lesao))
      .map((lesao): MudancaDto => ({ tipo: "TIRAR", parte: PARTE, id: lesao.id })),
    { tipo: "POR", parte: PARTE, elemento },
  ];
}
