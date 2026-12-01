import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

import { Aba } from '../../../../shared/ui/abas/aba.component';
import { Abas } from '../../../../shared/ui/abas/abas.component';
import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Gaveta } from '../../../../shared/ui/gaveta/gaveta.component';
import { CenaInvestigacaoLayout, type ModoCenaInvestigacao } from './cena-investigacao-layout.service';

type PainelCelular = 'palco' | 'quadro' | 'documentos' | 'mesa';

const CONSULTA_CELULAR = '(max-width: 560px)';
const CONSULTA_LARGO = '(min-width: 1500px)';
/**
 * A casca da cena de Investigação (`quadro-07`, direção "1 · O quadro é o palco"): documentos à
 * esquerda, o quadro no centro com o palco flutuando no canto, agentes e rolagens à direita. É a
 * mesma para mestre, jogador, espectador e prévia — quem muda é o conteúdo que cada papel projeta
 * nos quatro encaixes (`cenaEsquerda`, `cenaCentro`, `cenaPalco`, `cenaDireita`).
 *
 * Em largura menor a esquerda e a direita recolhem em gavetas (`medio`); no celular viram as abas
 * Palco · Quadro · Documentos · Mesa, e o palco aparece por cima quando algo é apresentado.
 *
 * Quando a tela provê o `CenaInvestigacaoLayout` (mestre e espectador), cada coluna recolhe numa faixa
 * fina no modo `largo` e o palco minimiza num selo, também no `medio`. O conteúdo recolhido continua
 * montado.
 */
@Component({
  selector: 'app-cena-investigacao',
  imports: [NgTemplateOutlet, Abas, Aba, Botao, BotaoIcone, Gaveta, Icone],
  templateUrl: './cena-investigacao.component.html',
  styleUrl: './cena-investigacao.component.scss',
})
export class CenaInvestigacao {
  /** Id do documento no palco (ou `null`): um palco novo reabre o aviso no celular. */
  readonly palcoDocumentoId = input<number | null>(null);
  /** Rótulo da esquerda (a coluna do mestre é a Biblioteca; a dos demais, o revelado). */
  readonly rotuloEsquerda = input('Documentos');
  readonly rotuloDireita = input('Mesa');

  protected readonly layout = inject(CenaInvestigacaoLayout, { optional: true });
  readonly modo = this.layout?.modo ?? signal<ModoCenaInvestigacao>('largo');
  protected readonly esquerdaRecolhida = computed(() => this.layout?.esquerdaRecolhida() ?? false);
  protected readonly direitaRecolhida = computed(() => this.layout?.direitaRecolhida() ?? false);
  protected readonly mesaAoLado = computed(() => this.layout?.mesaAoLado() ?? false);
  protected readonly palcoMinimizado = computed(() => this.layout?.palcoMinimizado() ?? false);
  protected readonly painel = signal<PainelCelular>('quadro');
  protected readonly gavetaEsquerda = signal(false);
  protected readonly gavetaDireita = signal(false);
  /** No celular, o palco por cima das outras abas pode ser dispensado até o próximo. */
  protected readonly palcoDispensado = signal(false);

  constructor() {
    const celular = globalThis.matchMedia?.(CONSULTA_CELULAR);
    const largo = globalThis.matchMedia?.(CONSULTA_LARGO);
    const atualizar = (): void =>
      this.modo.set(celular?.matches ? 'celular' : largo?.matches === false ? 'medio' : 'largo');
    atualizar();
    celular?.addEventListener('change', atualizar);
    largo?.addEventListener('change', atualizar);
    inject(DestroyRef).onDestroy(() => {
      celular?.removeEventListener('change', atualizar);
      largo?.removeEventListener('change', atualizar);
    });

    effect(() => {
      const id = this.palcoDocumentoId();
      untracked(() => {
        this.palcoDispensado.set(false);
        // Algo novo no palco reabre o selo: ninguém pode perder o que foi apresentado.
        if (id !== null) this.layout?.abrirPalco();
        if (id !== null && this.modo() === 'celular') this.painel.set('palco');
      });
    });
  }

  protected escolherPainel(painel: string): void {
    this.painel.set(painel as PainelCelular);
  }

  /** Traz o quadro à frente: aba no celular, gaveta dos documentos fechada em largura média. */
  mostrarQuadro(): void {
    this.painel.set('quadro');
    this.gavetaEsquerda.set(false);
  }
}
