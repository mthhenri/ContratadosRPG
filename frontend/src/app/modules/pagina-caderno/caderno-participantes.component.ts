import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Tooltip } from '../../shared/tooltip/tooltip.directive';
import type { ParticipanteCaderno } from './caderno-esquadrao-colaborativo.service';

/**
 * Quem está editando a página do esquadrão agora (P-039). Usado pelo Caderno e pelo editor de
 * página do quadro de investigação.
 */
@Component({
  selector: 'app-caderno-participantes',
  imports: [Tooltip],
  templateUrl: './caderno-participantes.component.html',
  styleUrl: './caderno-participantes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CadernoParticipantes {
  readonly participantes = input.required<readonly ParticipanteCaderno[]>();

  /** Inicial exibida no indicador — o nome completo vai só na tooltip. */
  protected inicial(nome: string): string {
    return nome.trim().charAt(0).toUpperCase() || '?';
  }
}
