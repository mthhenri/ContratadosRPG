import { Component, computed, input, output } from '@angular/core';

import type { QuadroDto } from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroZonaEnum } from '@contratados-rpg/shared/enums';
import { formatarQuadroQuando } from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Cartao } from '../../../../shared/ui/cartao/cartao.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { tituloDoLugar } from '../../quadro-apresentacao';
import { quandosDaLinha } from '../../quadro-tempo';

/**
 * "Ver em lista" (`quadro-09`): as linhas do tempo em coluna, agrupadas por "Quando" — a leitura de
 * uma vez só, no celular, do que a faixa mostra aos poucos.
 */
@Component({
  selector: 'app-quadro-linha-lista',
  imports: [Botao, BotaoIcone, Cartao, EstadoVazio, Icone, Tooltip],
  templateUrl: './quadro-linha-lista.component.html',
  styleUrl: './quadro-linha-lista.component.scss',
})
export class QuadroLinhaLista {
  readonly quadro = input.required<QuadroDto>();
  readonly fechar = output<void>();
  /** Vai até o item no mural. */
  readonly ir = output<number>();

  protected readonly linhas = computed(() => {
    const { zonas, lugares } = this.quadro();
    return zonas
      .filter((zona) => zona.tipo === TipoQuadroZonaEnum.LINHA_DO_TEMPO)
      .map((zona) => ({
        id: zona.id,
        nome: zona.nome,
        grupos: quandosDaLinha(lugares, zona.id).map((quando) => ({
          rotulo: formatarQuadroQuando(quando),
          itens: lugares
            .filter(
              (lugar) =>
                lugar.linhaZonaId === zona.id &&
                lugar.quando?.data === quando.data &&
                lugar.quando?.hora === quando.hora,
            )
            .map((lugar) => ({ id: lugar.id, titulo: tituloDoLugar(lugar) })),
        })),
      }));
  });
}
