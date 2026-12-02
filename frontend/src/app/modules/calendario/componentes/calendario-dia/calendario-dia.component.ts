import { Component, computed, input, output } from '@angular/core';

import type { CalendarioAnexoDto, CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';
import { lerCalendarioData, posicaoCalendarioDia } from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { rotuloDataCompleta, rotuloDataResumida, rotuloPeriodo } from '../../calendario-rotulos';
import { CalendarioAnexos } from '../calendario-anexos/calendario-anexos.component';

export interface CalendarioDiaMenuEvento {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/**
 * O dia aberto: a data, a navegação ‹ ›, os acontecimentos que tocam o dia e as ações de criar.
 * No desktop é o painel ao lado da grade; no celular a página o põe numa gaveta. Só apresenta: o
 * que cada ação faz (e o menu) é da página.
 */
@Component({
  selector: 'app-calendario-dia',
  imports: [Botao, BotaoIcone, CalendarioAnexos, Chip, EstadoVazio, Icone],
  templateUrl: './calendario-dia.component.html',
  styleUrl: './calendario-dia.component.scss',
})
export class CalendarioDia {
  readonly data = input.required<string>();
  readonly hoje = input<string | null>(null);
  readonly eventos = input<readonly CalendarioEventoDto[]>([]);
  /** Anexos presos ao próprio dia ("Preso ao dia"). */
  readonly anexosDoDia = input<readonly CalendarioAnexoDto[]>([]);
  readonly podeCriar = input(false);
  readonly ehMestre = input(false);
  /** Dentro da gaveta do celular: sem cartão próprio e sem o "×" (a gaveta já tem o dela). */
  readonly emGaveta = input(false);

  readonly navegou = output<-1 | 1>();
  readonly fechou = output<void>();
  readonly novoEvento = output<void>();
  readonly editou = output<number>();
  readonly menuEvento = output<CalendarioDiaMenuEvento>();
  readonly menuDia = output<{ x: number; y: number }>();
  readonly abriuAnexo = output<CalendarioAnexoDto>();
  readonly removeuAnexo = output<CalendarioAnexoDto>();

  protected readonly titulo = computed(() => rotuloDataCompleta(this.data()));
  /** Na gaveta do celular o título é curto ("qui, 12 mar"); o nome acessível segue completo. */
  protected readonly tituloVisivel = computed(() => {
    if (!this.emGaveta()) {
      return this.titulo();
    }
    const hoje = this.hoje();
    return rotuloDataResumida(this.data(), hoje === null ? null : (lerCalendarioData(hoje)?.ano ?? null));
  });
  protected readonly situacao = computed(() => {
    const hoje = this.hoje();
    if (hoje === null) {
      return null;
    }
    const posicao = posicaoCalendarioDia(this.data(), hoje);
    return posicao === 'HOJE' ? 'Hoje' : posicao === 'FUTURO' ? 'Futuro' : 'Passado';
  });

  protected periodo(evento: CalendarioEventoDto): string {
    return rotuloPeriodo(evento.inicioData, evento.fimData);
  }

  protected abrirMenuEvento(evento: MouseEvent, id: number): void {
    const botao = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuEvento.emit({ id, x: botao.right, y: botao.bottom });
  }

  protected abrirMenuDia(evento: MouseEvent): void {
    const botao = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuDia.emit({ x: botao.right, y: botao.bottom });
  }

  protected menuDoEvento(evento: MouseEvent, id: number): void {
    evento.preventDefault();
    this.menuEvento.emit({ id, x: evento.clientX, y: evento.clientY });
  }
}
