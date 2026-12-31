import { Component, DestroyRef, computed, inject, signal, viewChild, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import type { CampanhaPainelEspectadorDto } from '@contratados-rpg/shared/dtos/campanha';
import { TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';

import { SessaoService } from '../../../../core/services/sessao.service';
import { TopbarContextoService } from '../../../../core/services/topbar-contexto.service';
import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { ColunaAcoesRegiao } from '../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component';
import { ColunaAcoes } from '../../../../shared/ui/coluna-acoes/coluna-acoes.component';
import { CampanhaIrPara } from '../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component';
import { CampanhaService } from '../../../campanha/campanha.service';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { QuadroTela } from '../../componentes/quadro-tela/quadro-tela.component';
import { QuadroStore } from '../../quadro.store';

/**
 * Quadro do espectador (`quadro-02`) — `campanhas/:id/espectador/quadro`, atrás do mesmo
 * `espectadorCampanhaResolver` das outras telas dele. Só o quadro dos jogadores, em só leitura e
 * sem nenhum item "Só eu vejo" — inclusive na prévia do mestre, cuja resposta os traria.
 */
@Component({
  selector: 'app-quadro-espectador',
  imports: [
    RouterLink,
    BibliotecaFlutuante,
    BotaoIcone,
    CampanhaIrPara,
    Chip,
    ColunaAcoes,
    ColunaAcoesRegiao,
    Icone,
    QuadroTela,
    Tooltip,
  ],
  providers: [QuadroStore],
  templateUrl: './quadro-espectador.page.html',
  styleUrl: './quadro-espectador.page.scss',
})
export class QuadroEspectador {
  private readonly rotaAtiva = inject(ActivatedRoute);
  private readonly campanhaService = inject(CampanhaService);
  private readonly sessaoService = inject(SessaoService);
  private readonly topbarContexto = inject(TopbarContextoService);
  private readonly store = inject(QuadroStore);

  protected readonly campanhaId = Number(this.rotaAtiva.snapshot.paramMap.get('id'));
  protected readonly campanhaNome =
    (this.rotaAtiva.snapshot.data?.['painelEspectador'] as CampanhaPainelEspectadorDto | undefined)
      ?.campanha.nome ?? '';

  /** Para os nomes de quem está no quadro. */
  protected readonly membros =
    (this.rotaAtiva.snapshot.data?.['painelEspectador'] as CampanhaPainelEspectadorDto | undefined)
      ?.membros ?? [];

  /** Mestre vendo como espectador; `null` até saber. */
  protected readonly ehMestrePreview = signal<boolean | null>(null);

  private readonly bibliotecaRef = viewChild<BibliotecaFlutuante>('biblioteca');
  protected readonly bibliotecaAberta = computed(() =>
    this.ehMestrePreview() === false ? (this.bibliotecaRef()?.aberto() ?? false) : null,
  );

  constructor() {
    // O Mestre conferindo a visão do espectador continua sendo o Mestre, em prévia.
    effect(() => {
      const mestre = this.ehMestrePreview() === true;
      this.topbarContexto.definirCampanha(
        this.campanhaNome
          ? {
              id: this.campanhaId,
              nome: this.campanhaNome,
              papel: mestre ? 'MESTRE' : 'ESPECTADOR',
              previa: mestre ? { tipo: 'espectador' } : null,
            }
          : null,
      );
    });
    inject(DestroyRef).onDestroy(() => this.topbarContexto.limpar());

    this.campanhaService.listar().pipe(takeUntilDestroyed()).subscribe({
      next: (campanhas) =>
        this.ehMestrePreview.set(
          campanhas.find((item) => item.id === this.campanhaId)?.papel ===
            TipoCampanhaMembroPapelEnum.MESTRE,
        ),
      // Sem a lista, vale o espectador real.
      error: () => this.ehMestrePreview.set(false),
    });

    this.store.iniciar({
      campanhaId: this.campanhaId,
      leitor: {
        usuarioId: this.sessaoService.usuario()?.id ?? 0,
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      },
      rotaEspectador: true,
    });
  }

  protected alternarBiblioteca(): void {
    this.bibliotecaRef()?.alternar();
  }
}
