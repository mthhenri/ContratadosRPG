import { Component, input, output } from '@angular/core';

import type { CalendarioAnexoDto } from '@contratados-rpg/shared/dtos/calendario';
import { TipoCalendarioAnexoEnum } from '@contratados-rpg/shared/enums';

import { Icone, type IconeNome } from '../../../../shared/icone/icone.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';

/** Rótulo do anexo: o título quando se pode abrir; senão nunca o título (anexo bloqueado). */
export function rotuloAnexo(anexo: CalendarioAnexoDto): string {
  if (!anexo.bloqueado) {
    return anexo.titulo ?? 'Sem título';
  }
  return anexo.autorNome ? `Página pessoal de ${anexo.autorNome}` : 'Conteúdo bloqueado';
}

/**
 * Lista de anexos de um dia ou de um acontecimento. Clicar abre o alvo (a página hospedeira abre a
 * janela da Biblioteca ou do Caderno); o anexo bloqueado aparece sem título e sem ação de abrir.
 * Só apresenta: abrir e remover são da página.
 */
@Component({
  selector: 'app-calendario-anexos',
  imports: [BotaoIcone, Icone, Tooltip],
  templateUrl: './calendario-anexos.component.html',
  styleUrl: './calendario-anexos.component.scss',
})
export class CalendarioAnexos {
  readonly anexos = input<readonly CalendarioAnexoDto[]>([]);
  readonly abriu = output<CalendarioAnexoDto>();
  readonly removeu = output<CalendarioAnexoDto>();

  protected rotulo = rotuloAnexo;

  protected icone(anexo: CalendarioAnexoDto): IconeNome {
    if (anexo.bloqueado) {
      return 'senha';
    }
    return anexo.tipo === TipoCalendarioAnexoEnum.DOCUMENTO ? 'biblioteca' : 'caderno';
  }

  protected tipoRotulo(anexo: CalendarioAnexoDto): string {
    return anexo.tipo === TipoCalendarioAnexoEnum.DOCUMENTO ? 'Documento' : 'Página do caderno';
  }
}
