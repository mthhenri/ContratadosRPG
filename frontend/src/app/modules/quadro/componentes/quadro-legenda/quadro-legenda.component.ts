import { Component, computed, input, output } from '@angular/core';

import type { QuadroDto } from '@contratados-rpg/shared/dtos/quadro';

import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { SegmentadoItem } from '../../../../shared/ui/segmentado/segmentado-item.component';
import { Segmentado } from '../../../../shared/ui/segmentado/segmentado.component';
import { formaDoLugar } from '../../quadro-apresentacao';
import type { DestaqueDoQuadro } from '../quadro-mural/quadro-mural.component';

interface EntradaDaLegenda {
  readonly destaque: number | 'biblioteca';
  readonly nome: string;
  readonly cor: string;
  readonly quantidade: number;
}

/**
 * Legenda flutuante (`quadro-02`): as categorias com contagem, mais a Biblioteca; clicar destaca os
 * itens e clicar de novo desfaz. Recolhida, mostra só as cores.
 */
@Component({
  selector: 'app-quadro-legenda',
  imports: [Botao, Icone, Segmentado, SegmentadoItem],
  templateUrl: './quadro-legenda.component.html',
  styleUrl: './quadro-legenda.component.scss',
})
export class QuadroLegenda {
  readonly quadro = input.required<QuadroDto>();
  readonly destaque = input<DestaqueDoQuadro>(null);
  readonly recolhida = input(false);

  readonly destacar = output<DestaqueDoQuadro>();
  readonly recolher = output<boolean>();

  protected readonly entradas = computed<readonly EntradaDaLegenda[]>(() => {
    const quadro = this.quadro();
    return [
      ...quadro.categorias.map((categoria) => ({
        destaque: categoria.id,
        nome: categoria.nome,
        cor: `var(--quadro-papel-${categoria.cor})`,
        quantidade: quadro.lugares.filter((lugar) => lugar.categoriaId === categoria.id).length,
      })),
      {
        destaque: 'biblioteca' as const,
        nome: 'Biblioteca',
        cor: 'var(--quadro-papel-documento)',
        quantidade: quadro.lugares.filter((lugar) => {
          const forma = formaDoLugar(lugar);
          return forma === 'documento' || forma === 'foto';
        }).length,
      },
    ];
  });

  protected alternar(entrada: EntradaDaLegenda): void {
    this.destacar.emit(this.destaque() === entrada.destaque ? null : entrada.destaque);
  }
}
