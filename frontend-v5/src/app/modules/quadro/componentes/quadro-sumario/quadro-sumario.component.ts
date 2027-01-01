import { Component, computed, input, output } from '@angular/core';

import type {
  QuadroDto,
  QuadroNotaDto,
  QuadroPaginaDto,
} from '@contratados-rpg/shared/dtos/quadro';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Cartao } from '../../../../shared/ui/cartao/cartao.component';
import {
  ROTULO_FORMA,
  agruparPorCategoria,
  ehPrivado,
  formaDoLugar,
  tituloDoLugar,
} from '../../quadro-apresentacao';
import { Linha } from '../../../../shared/ui/linha/linha.component';

/**
 * Painel "Sumário" (`quadro-02`): os itens do quadro agrupados por categoria, com "ir até o item",
 * e as **notas e páginas fora do quadro** — tirar um item nunca o apaga; no quadro de origem ele pode
 * ser preso de novo (em só leitura, a lista não tem ação).
 */
@Component({
  selector: 'app-quadro-sumario',
  imports: [Linha, Botao, BotaoIcone, Cartao, Icone, Tooltip],
  templateUrl: './quadro-sumario.component.html',
  styleUrl: './quadro-sumario.component.scss',
})
export class QuadroSumario {
  readonly quadro = input.required<QuadroDto>();
  readonly editavel = input(false);

  readonly fechar = output<void>();
  readonly ir = output<number>();
  readonly prenderDeNovo = output<QuadroNotaDto>();
  readonly prenderPaginaDeNovo = output<QuadroPaginaDto>();

  protected readonly titulo = computed(() => {
    const quantidade = this.quadro().lugares.length;
    return `Sumário · ${quantidade} ${quantidade === 1 ? 'item' : 'itens'}`;
  });

  protected readonly grupos = computed(() =>
    agruparPorCategoria(this.quadro()).map((grupo) => ({
      id: grupo.categoria?.id ?? 0,
      nome: grupo.categoria?.nome ?? 'Sem categoria',
      cor: grupo.categoria
        ? `var(--quadro-papel-${grupo.categoria.cor})`
        : 'var(--quadro-papel-sem)',
      itens: grupo.lugares.map((lugar) => {
        const forma = formaDoLugar(lugar);
        return {
          id: lugar.id,
          marca: forma === 'nota' ? null : ROTULO_FORMA[forma],
          titulo: tituloDoLugar(lugar),
          privado: ehPrivado(lugar),
        };
      }),
    })),
  );
}
