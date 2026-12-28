import { Component, computed, input, output } from '@angular/core';

import type { CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';
import { calendarioDataParaDias, duracaoCalendarioDias } from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { rotuloData, rotuloDiaDaSemana } from '../../calendario-rotulos';

/**
 * Faixa "Hoje no jogo": a data do jogo, o dia da semana e o acontecimento em andamento ("dia 3 de
 * 5"). O mestre tem "Mudar hoje"; enquanto ele não definiu o dia, a faixa o avisa.
 */
@Component({
  selector: 'app-calendario-faixa-hoje',
  imports: [Botao, Icone],
  templateUrl: './calendario-faixa-hoje.component.html',
  styleUrl: './calendario-faixa-hoje.component.scss',
})
export class CalendarioFaixaHoje {
  readonly hoje = input<string | null>(null);
  readonly eventos = input<readonly CalendarioEventoDto[]>([]);
  readonly podeAlterarHoje = input(false);

  readonly mudarHoje = output<void>();
  readonly irParaHoje = output<void>();

  protected readonly dataLonga = computed(() => {
    const hoje = this.hoje();
    return hoje ? rotuloData(hoje) : '';
  });
  protected readonly diaSemana = computed(() => {
    const hoje = this.hoje();
    return hoje ? rotuloDiaDaSemana(hoje) : '';
  });

  /** Os acontecimentos que tocam o dia de hoje, o primeiro com a posição no período. */
  protected readonly andamento = computed(() => {
    const hoje = this.hoje();
    if (!hoje) {
      return [];
    }
    return this.eventos()
      .filter(
        (evento) =>
          evento.inicioData <= hoje && (evento.fimData ?? evento.inicioData) >= hoje,
      )
      .map((evento) => ({
        id: evento.id,
        titulo: evento.titulo,
        cor: evento.cor,
        posicao:
          duracaoCalendarioDias(evento.inicioData, evento.fimData) > 1
            ? `dia ${calendarioDataParaDias(hoje) - calendarioDataParaDias(evento.inicioData) + 1} de ${duracaoCalendarioDias(evento.inicioData, evento.fimData)}`
            : 'hoje',
      }));
  });
}
