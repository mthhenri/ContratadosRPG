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

/** `largo`: três colunas; `medio`: colunas laterais em gavetas; `celular`: abas. */
export type ModoCenaInvestigacao = 'largo' | 'medio' | 'celular';
type PainelCelular = 'palco' | 'quadro' | 'documentos' | 'mesa';

const CONSULTA_CELULAR = '(max-width: 560px)';
const CONSULTA_LARGO = '(min-width: 1500px)';
const CHAVE_PREFERENCIAS = 'contratados-rpg:investigacao-mestre';

/** O que o mestre deixou recolhido, lembrado no navegador dele. */
interface PreferenciasCena {
  readonly esquerda: boolean;
  readonly agentes: boolean;
  readonly rolagens: boolean;
  readonly palco: boolean;
}

/**
 * A casca da cena de Investigação (`quadro-07`, direção "1 · O quadro é o palco"): documentos à
 * esquerda, o quadro no centro com o palco flutuando no canto, agentes e rolagens à direita. É a
 * mesma para mestre, jogador, espectador e prévia — quem muda é o conteúdo que cada papel projeta
 * nos quatro encaixes (`cenaEsquerda`, `cenaCentro`, `cenaPalco`, `cenaDireita`).
 *
 * Em largura menor a esquerda e a direita recolhem em gavetas (`medio`); no celular viram as abas
 * Palco · Quadro · Documentos · Mesa, e o palco aparece por cima quando algo é apresentado.
 *
 * Com `recolhivel` (a tela do mestre) cada coluna recolhe numa faixa fina no modo `largo` e o palco
 * minimiza num selo, também no `medio`. O conteúdo recolhido continua montado.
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

  /** Liga o recolher das colunas e do palco — só o mestre. */
  readonly recolhivel = input(false);

  readonly modo = signal<ModoCenaInvestigacao>('largo');
  private readonly preferencias = signal<PreferenciasCena>(carregarPreferencias());
  protected readonly esquerdaRecolhida = computed(
    () => this.recolhivel() && this.modo() === 'largo' && this.preferencias().esquerda,
  );
  /** As duas partes da Mesa fecham em separado; quem a desenha arruma a que ficou. */
  readonly agentesRecolhidos = computed(
    () => this.recolhivel() && this.modo() === 'largo' && this.preferencias().agentes,
  );
  readonly rolagensRecolhidas = computed(
    () => this.recolhivel() && this.modo() === 'largo' && this.preferencias().rolagens,
  );
  /** Com as duas fechadas a coluna inteira vira a faixa fina. */
  protected readonly direitaRecolhida = computed(
    () => this.agentesRecolhidos() && this.rolagensRecolhidas(),
  );
  /** Biblioteca recolhida e as duas abertas: sobra largura para pô-las lado a lado. */
  readonly mesaAoLado = computed(
    () => this.esquerdaRecolhida() && !this.agentesRecolhidos() && !this.rolagensRecolhidas(),
  );
  protected readonly palcoMinimizado = computed(
    () => this.recolhivel() && this.modo() !== 'celular' && this.preferencias().palco,
  );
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
        // Algo novo no palco reabre o selo: o mestre precisa ver o que a mesa está vendo.
        if (id !== null && this.recolhivel()) this.alterarPreferencias({ palco: false });
        if (id !== null && this.modo() === 'celular') this.painel.set('palco');
      });
    });
  }

  recolherEsquerda(): void {
    this.alterarPreferencias({ esquerda: true });
  }

  recolherAgentes(): void {
    this.alterarPreferencias({ agentes: true });
  }

  abrirAgentes(): void {
    this.alterarPreferencias({ agentes: false });
  }

  recolherRolagens(): void {
    this.alterarPreferencias({ rolagens: true });
  }

  abrirRolagens(): void {
    this.alterarPreferencias({ rolagens: false });
  }

  minimizarPalco(): void {
    this.alterarPreferencias({ palco: true });
  }

  protected alterarPreferencias(mudanca: Partial<PreferenciasCena>): void {
    const proximas = { ...this.preferencias(), ...mudanca };
    this.preferencias.set(proximas);
    try {
      globalThis.localStorage?.setItem(CHAVE_PREFERENCIAS, JSON.stringify(proximas));
    } catch {
      // Sem armazenamento, a escolha vale só até sair da tela.
    }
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

function carregarPreferencias(): PreferenciasCena {
  const padrao: PreferenciasCena = { esquerda: false, agentes: false, rolagens: false, palco: false };
  try {
    const salvo = globalThis.localStorage?.getItem(CHAVE_PREFERENCIAS);
    return salvo ? { ...padrao, ...(JSON.parse(salvo) as Partial<PreferenciasCena>) } : padrao;
  } catch {
    return padrao;
  }
}
