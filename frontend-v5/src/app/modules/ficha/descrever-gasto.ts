import type { UsoMarcado } from "./usos-agente";

/** "Usou Força Bruta, 2 E." Vazio quando nada foi marcado. */
export function descreverGasto(usos: readonly UsoMarcado[], energia: number): string {
  if (usos.length === 0) return "";
  const nomes = usos.map(({ usavel }) => usavel.nome).join(" e ");
  return `Usou ${nomes}${energia > 0 ? `, ${energia} E` : ""}.`;
}
