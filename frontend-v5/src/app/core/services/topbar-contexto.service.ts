import { Injectable, signal } from '@angular/core';
import type { TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';

import type { IconeNome } from '../../shared/icone/icone.component';

/** A campanha que a página atual mostra, do jeito que a navegação precisa. */
export interface CampanhaNavegacao {
  readonly id: number;
  readonly nome: string;
  readonly papel: `${TipoCampanhaMembroPapelEnum}`;
  /** O Mestre conferindo a visão de um jogador ou do espectador. */
  readonly previa?: {
    readonly tipo: 'jogador' | 'espectador';
    readonly usuarioAlvoId?: number;
  } | null;
}

/** Uma ação sobre a ficha aberta, mostrada na gaveta "Esta ficha". */
export interface AcaoFicha {
  readonly rotulo: string;
  readonly icone: IconeNome;
  readonly perigo?: boolean;
  readonly fazer: () => void;
}

/**
 * Onde a pessoa está: em qual campanha ou ficha. A barra é montada uma vez, fora do
 * `router-outlet`, e não sabe disso sozinha. Cada página informa o que carregou e limpa ao sair
 * (`DestroyRef.onDestroy`).
 */
@Injectable({ providedIn: 'root' })
export class TopbarContextoService {
  private readonly campanhaAtual = signal<CampanhaNavegacao | null>(null);
  private readonly fichaAtual = signal<string | null>(null);

  readonly campanha = this.campanhaAtual.asReadonly();
  private readonly acoesAtuais = signal<readonly AcaoFicha[]>([]);
  readonly ficha = this.fichaAtual.asReadonly();
  readonly acoesFicha = this.acoesAtuais.asReadonly();

  definirAcoesFicha(acoes: readonly AcaoFicha[]): void {
    this.acoesAtuais.set(acoes);
  }

  definirCampanha(campanha: CampanhaNavegacao | null): void {
    this.campanhaAtual.set(campanha);
  }

  /** O nome da ficha aberta, ou "Novo agente". */
  definirFicha(nome: string | null): void {
    this.fichaAtual.set(nome);
  }

  limpar(): void {
    this.campanhaAtual.set(null);
    this.fichaAtual.set(null);
    this.acoesAtuais.set([]);
  }
}
