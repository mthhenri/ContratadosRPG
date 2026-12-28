import type { CalendarioAnexoDto, CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';
import {
  calendarioDataParaDias,
  compararCalendarioData,
  corTextoSobreFaixaCalendario,
  duracaoCalendarioDias,
  fimEfetivoCalendario,
  intervaloContemCalendarioData,
  montarGradeCalendarioMes,
  recortarFaixaPorSemana,
  somarDiasCalendario,
} from '@contratados-rpg/shared/validators';

import type { GradeCalendarioFaixa } from '../../shared/ui/grade-calendario/grade-calendario.component';

/** Janela `[inicioData, fimData]` do mês: da primeira à última data da grade (com os dias de borda). */
export function janelaDoMes(ano: number, mes: number): { inicioData: string; fimData: string } {
  const semanas = montarGradeCalendarioMes(ano, mes);
  return { inicioData: semanas[0][0].data, fimData: semanas[semanas.length - 1][6].data };
}

/** Janela da agenda em volta do "hoje" do jogo: um pouco de passado e bastante futuro. */
export function janelaDaAgenda(hoje: string): { inicioData: string; fimData: string } {
  return { inicioData: somarDiasCalendario(hoje, -45), fimData: somarDiasCalendario(hoje, 120) };
}

/**
 * Converte os acontecimentos em faixas já recortadas por semana para `app-grade-calendario`. O texto
 * da faixa vem da luminância da cor (4,5:1); o acontecimento de um dia vira ponto e o do futuro,
 * quando há "hoje", é desenhado como planejado (tracejado).
 */
export function eventosParaFaixas(
  eventos: readonly CalendarioEventoDto[],
  ano: number,
  mes: number,
  hoje: string | null,
): GradeCalendarioFaixa[] {
  const semanas = montarGradeCalendarioMes(ano, mes);
  return eventos.flatMap((evento) =>
    recortarFaixaPorSemana(semanas, evento.inicioData, evento.fimData).map((pedaco) => ({
      ...pedaco,
      id: evento.id,
      rotulo: evento.oculto ? `${evento.titulo} (oculto)` : evento.titulo,
      cor: evento.cor,
      corTexto: corTextoSobreFaixaCalendario(evento.cor),
      estilo: duracaoCalendarioDias(evento.inicioData, evento.fimData) > 1 ? ('faixa' as const) : ('ponto' as const),
      planejado: hoje !== null && compararCalendarioData(evento.inicioData, hoje) > 0,
    })),
  );
}

/** Quantos anexos há presos a cada dia (marcador da grade): do dia e dos acontecimentos que o tocam. */
export function marcadoresDeAnexos(
  eventos: readonly CalendarioEventoDto[],
  anexosDoDia: readonly CalendarioAnexoDto[],
  inicioData: string,
  fimData: string,
): Record<string, number> {
  const marcadores: Record<string, number> = {};
  for (const anexo of anexosDoDia) {
    if (anexo.anexoData) {
      marcadores[anexo.anexoData] = (marcadores[anexo.anexoData] ?? 0) + 1;
    }
  }
  for (const evento of eventos) {
    if (evento.anexos.length === 0) {
      continue;
    }
    const de = Math.max(calendarioDataParaDias(evento.inicioData), calendarioDataParaDias(inicioData));
    const ate = Math.min(
      calendarioDataParaDias(fimEfetivoCalendario(evento.inicioData, evento.fimData)),
      calendarioDataParaDias(fimData),
    );
    for (let dias = de; dias <= ate; dias += 1) {
      const dia = somarDiasCalendario(inicioData, dias - calendarioDataParaDias(inicioData));
      marcadores[dia] = (marcadores[dia] ?? 0) + evento.anexos.length;
    }
  }
  return marcadores;
}

/** Os acontecimentos que tocam o dia, na ordem de início (e, no empate, do mais longo ao mais curto). */
export function eventosDoDia(
  eventos: readonly CalendarioEventoDto[],
  dia: string,
): CalendarioEventoDto[] {
  return eventos
    .filter((evento) => intervaloContemCalendarioData(evento.inicioData, evento.fimData, dia))
    .sort(
      (a, b) =>
        compararCalendarioData(a.inicioData, b.inicioData) ||
        duracaoCalendarioDias(b.inicioData, b.fimData) - duracaoCalendarioDias(a.inicioData, a.fimData) ||
        a.id - b.id,
    );
}

export interface CalendarioAgendaGrupos {
  readonly porVir: CalendarioEventoDto[];
  readonly hoje: CalendarioEventoDto[];
  readonly antes: CalendarioEventoDto[];
}

/** "Por vir" (do mais próximo), "Hoje" (em andamento) e "Antes" (do mais recente). */
export function agruparAgenda(
  eventos: readonly CalendarioEventoDto[],
  hoje: string,
): CalendarioAgendaGrupos {
  const porVir: CalendarioEventoDto[] = [];
  const emAndamento: CalendarioEventoDto[] = [];
  const antes: CalendarioEventoDto[] = [];
  for (const evento of eventos) {
    if (compararCalendarioData(evento.inicioData, hoje) > 0) {
      porVir.push(evento);
    } else if (compararCalendarioData(fimEfetivoCalendario(evento.inicioData, evento.fimData), hoje) < 0) {
      antes.push(evento);
    } else {
      emAndamento.push(evento);
    }
  }
  porVir.sort((a, b) => compararCalendarioData(a.inicioData, b.inicioData) || a.id - b.id);
  emAndamento.sort((a, b) => compararCalendarioData(a.inicioData, b.inicioData) || a.id - b.id);
  antes.sort(
    (a, b) =>
      compararCalendarioData(
        fimEfetivoCalendario(b.inicioData, b.fimData),
        fimEfetivoCalendario(a.inicioData, a.fimData),
      ) || a.id - b.id,
  );
  return { porVir, hoje: emAndamento, antes };
}
