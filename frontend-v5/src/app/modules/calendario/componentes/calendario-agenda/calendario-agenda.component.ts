import { Component, computed, input, output } from '@angular/core';

import type { CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';
import { calendarioDataParaDias, duracaoCalendarioDias } from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { agruparAgenda } from '../../calendario-faixas';
import { rotuloPeriodo } from '../../calendario-rotulos';
import { Linha } from '../../../../shared/ui/linha/linha.component';

/**
 * Visão Agenda (a padrão no celular): lista cronológica em "Por vir", "Hoje" e "Antes", cada
 * acontecimento com a sua faixa de cor, o período e o andamento. Só apresenta; clicar abre o dia.
 */
@Component({
  selector: 'app-calendario-agenda',
  imports: [Linha, Chip, EstadoVazio, Icone],
  templateUrl: './calendario-agenda.component.html',
  styleUrl: './calendario-agenda.component.scss',
})
export class CalendarioAgenda {
  readonly eventos = input<readonly CalendarioEventoDto[]>([]);
  readonly hoje = input<string | null>(null);

  readonly abriu = output<CalendarioEventoDto>();
  readonly menu = output<{ id: number; x: number; y: number }>();

  protected readonly grupos = computed(() => {
    const hoje = this.hoje();
    if (hoje === null) {
      return [];
    }
    const { porVir, hoje: emAndamento, antes } = agruparAgenda(this.eventos(), hoje);
    return [
      { chave: 'por-vir', titulo: 'Por vir', eventos: porVir },
      { chave: 'hoje', titulo: 'Hoje', eventos: emAndamento },
      { chave: 'antes', titulo: 'Antes', eventos: antes },
    ].filter((grupo) => grupo.eventos.length > 0);
  });

  protected periodo(evento: CalendarioEventoDto): string {
    return rotuloPeriodo(evento.inicioData, evento.fimData);
  }

  protected detalhe(evento: CalendarioEventoDto): string {
    const hoje = this.hoje();
    const duracao = duracaoCalendarioDias(evento.inicioData, evento.fimData);
    if (hoje === null) {
      return '';
    }
    if (evento.inicioData > hoje) {
      return `em ${calendarioDataParaDias(evento.inicioData) - calendarioDataParaDias(hoje)} d`;
    }
    if ((evento.fimData ?? evento.inicioData) >= hoje) {
      return duracao > 1
        ? `dia ${calendarioDataParaDias(hoje) - calendarioDataParaDias(evento.inicioData) + 1} de ${duracao}`
        : 'hoje';
    }
    return duracao > 1 ? `${duracao} dias` : '';
  }

  protected aoMenu(evento: MouseEvent, id: number): void {
    evento.preventDefault();
    this.menu.emit({ id, x: evento.clientX, y: evento.clientY });
  }
}
