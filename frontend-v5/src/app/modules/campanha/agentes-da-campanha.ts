import type {
  CampanhaMembroFichaResumoDto, CampanhaMembroResumoDto,
} from "@contratados-rpg/shared/dtos/campanha";

import type { AgenteListado } from "../ficha/acervo.service";

/** Um agente da campanha. Sem acesso à ficha, só chegam o nome, a formação e as condições dela. */
export interface AgenteDaCampanha {
  readonly membro: CampanhaMembroResumoDto;
  readonly resumo: CampanhaMembroFichaResumoDto;
  readonly aberto: AgenteListado | null;
}

/** Os agentes de todos, os de quem está olhando primeiro. */
export function juntarAgentes(
  membros: readonly CampanhaMembroResumoDto[], abertos: readonly AgenteListado[], usuarioId: number,
): readonly AgenteDaCampanha[] {
  const porId = new Map(abertos.map((agente) => [agente.id, agente]));
  const meu = ({ membro }: AgenteDaCampanha) => Number(membro.usuarioId === usuarioId);
  return membros
    .flatMap((membro) => membro.fichas.map((resumo): AgenteDaCampanha =>
      ({ membro, resumo, aberto: porId.get(resumo.id) ?? null })))
    .sort((um, outro) =>
      meu(outro) - meu(um) || um.resumo.nome.localeCompare(outro.resumo.nome, "pt-BR"));
}
