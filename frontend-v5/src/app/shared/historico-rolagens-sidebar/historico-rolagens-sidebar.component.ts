import { Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';

import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';

import { AutoFocus } from '../auto-focus/auto-focus.directive';
import { Icone } from '../icone/icone.component';
import { OverflowFade } from '../overflow-fade/overflow-fade.directive';
import { montarAutoriaRolagem } from "../cartao-rolagem/autoria-rolagem.util";
import { CartaoRolagem } from '../cartao-rolagem/cartao-rolagem.component';
import { Tooltip } from '../tooltip/tooltip.directive';
import { Botao } from '../ui/botao/botao.component';
import { BotaoIcone } from '../ui/botao-icone/botao-icone.component';
import { EstadoVazio } from '../ui/estado-vazio/estado-vazio.component';
import { Esqueleto } from '../ui/esqueleto/esqueleto.component';
import {
  HistoricoRolagensJanelaService,
  type OrigemJanelaCampanha,
} from './historico-rolagens-janela.service';

/**
 * O histórico de rolagens da campanha. Só apresenta: quem usa já leu as rolagens e abre o painel por
 * `aberto`, com o item da coluna de ações.
 *
 * O painel é `position: fixed` e não pode viver dentro de um ancestral com `overflow` e `mask-image`
 * (`appOverflowFade`), que recortaria a pintura dele.
 */
@Component({
  selector: 'app-historico-rolagens-sidebar',
  imports: [
    Icone,
    CartaoRolagem,
    OverflowFade,
    AutoFocus,
    Tooltip,
    Botao,
    BotaoIcone,
    EstadoVazio,
    Esqueleto,
  ],
  templateUrl: './historico-rolagens-sidebar.component.html',
  styleUrl: './historico-rolagens-sidebar.component.scss',
})
export class HistoricoRolagensSidebar {
  private readonly janelaHistorico = inject(HistoricoRolagensJanelaService);
  readonly titulo = input('Histórico de Rolagens');
  readonly itens = input.required<readonly RolagemResumoDto[]>();
  readonly carregando = input(false);
  readonly carregandoMais = input(false);
  readonly temMais = input(false);
  /**
   * Coluna fixa da página em vez de painel sobreposto: sempre
   * renderizada, sem fundo, sem botão de fechar, sem animação e sem foco automático.
   * O painel preenche o container posicionado que o hospeda (`position: absolute; inset: 0`), então
   * quem hospeda define a largura e a altura — a lista rola por dentro, sem alargar a linha.
   */
  readonly fixo = input(false);
  /** ID presente quando o histórico pertence ao feed da campanha, inclusive em colunas fixas. */
  readonly campanhaIdJanela = input<number | null>(null);
  /** Só muda o "Voltar" da janela da campanha; `espectador` nas visões do espectador. */
  readonly origemJanela = input<OrigemJanelaCampanha>('campanha');

  readonly carregarMais = output<void>();

  /** Estado bidirecional para a página reservar a faixa da barra lateral quando ela está aberta. */
  readonly aberto = model(false);
  /** Mantém o DOM durante a saída, mesmo depois de devolver a coluna para a página. */
  protected readonly painelRenderizado = signal(false);
  protected readonly saindo = signal(false);
  /** O painel existe no DOM: sempre na coluna fixa; no modo sobreposto, só enquanto aberto/saindo. */
  protected readonly emJanela = computed(() => {
    const campanhaId = this.campanhaIdJanela();
    return campanhaId !== null && this.janelaHistorico.estaAbertaCampanha(campanhaId);
  });
  protected readonly renderizado = computed(
    () => !this.emJanela() && (this.fixo() || this.painelRenderizado()),
  );
  private encerramentoPendente: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // `aberto` muda pelo botão do painel ou pela página; os dois caminhos desmontam depois da saída.
    effect(() => {
      if (this.aberto()) {
        if (this.encerramentoPendente) {
          clearTimeout(this.encerramentoPendente);
          this.encerramentoPendente = null;
        }
        this.painelRenderizado.set(true);
        this.saindo.set(false);
        return;
      }
      untracked(() => {
        if (!this.painelRenderizado()) {
          return;
        }
        this.saindo.set(true);
        this.encerramentoPendente = setTimeout(() => {
          this.painelRenderizado.set(false);
          this.saindo.set(false);
          this.encerramentoPendente = null;
        }, 260);
      });
    });
  }

  protected fechar(): void {
    this.aberto.set(false);
  }

  protected abrirEmJanela(): void {
    const campanhaId = this.campanhaIdJanela();
    if (campanhaId !== null) this.janelaHistorico.abrirCampanha(campanhaId, this.origemJanela());
  }

  /** Autor + (opcionalmente) a origem da rolagem — ver `montarAutoriaRolagem`. */
  protected metaAutor(item: RolagemResumoDto): string {
    return montarAutoriaRolagem(item);
  }
}
