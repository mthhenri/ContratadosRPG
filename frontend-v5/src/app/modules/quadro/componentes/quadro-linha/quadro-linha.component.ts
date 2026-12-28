import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { ParticipanteCaderno } from '../../../pagina-caderno/caderno-esquadrao-colaborativo.service';
import { CadernoParticipantes } from '../../../pagina-caderno/caderno-participantes.component';

/** A linha "No quadro" (`quadro-06`): conexão, quem está ali e a última coisa feita. */
@Component({
  selector: 'app-quadro-linha',
  imports: [CadernoParticipantes],
  templateUrl: './quadro-linha.component.html',
  styleUrl: './quadro-linha.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuadroLinha {
  /** O quadro do mestre não tem presença: só ele o vê. */
  readonly doMestre = input(false);
  readonly conectado = input(false);
  readonly pessoas = input<readonly ParticipanteCaderno[]>([]);
  readonly acao = input<{ readonly nome: string; readonly texto: string } | null>(null);
}
