import { computed, Injectable, signal } from '@angular/core';

/** `largo`: três colunas; `medio`: colunas laterais em gavetas; `celular`: abas. */
export type ModoCenaInvestigacao = 'largo' | 'medio' | 'celular';

const CHAVE_PREFERENCIAS = 'contratados-rpg:investigacao-mestre';

/** O que ficou recolhido, lembrado no navegador de quem olha. */
interface PreferenciasCena {
  readonly esquerda: boolean;
  readonly agentes: boolean;
  readonly rolagens: boolean;
  readonly palco: boolean;
}

/**
 * O que está recolhido na cena de Investigação (mestre e espectador). A tela que o **provê** ganha
 * colunas, partes da Mesa e palco recolhíveis; quem não o provê (jogador, prévia) fica como sempre.
 * A casca (`app-cena-investigacao`) escreve o `modo`; colunas só recolhem no `largo`, o palco também
 * no `medio`.
 */
@Injectable()
export class CenaInvestigacaoLayout {
  readonly modo = signal<ModoCenaInvestigacao>('largo');
  private readonly preferencias = signal<PreferenciasCena>(carregarPreferencias());

  readonly esquerdaRecolhida = computed(
    () => this.modo() === 'largo' && this.preferencias().esquerda,
  );
  /** As duas partes da Mesa fecham em separado; quem a desenha arruma a que ficou. */
  readonly agentesRecolhidos = computed(
    () => this.modo() === 'largo' && this.preferencias().agentes,
  );
  readonly rolagensRecolhidas = computed(
    () => this.modo() === 'largo' && this.preferencias().rolagens,
  );
  /** Com as duas fechadas a coluna inteira vira a faixa fina. */
  readonly direitaRecolhida = computed(
    () => this.agentesRecolhidos() && this.rolagensRecolhidas(),
  );
  /** Esquerda recolhida e as duas abertas: sobra largura para pô-las lado a lado. */
  readonly mesaAoLado = computed(
    () => this.esquerdaRecolhida() && !this.agentesRecolhidos() && !this.rolagensRecolhidas(),
  );
  readonly palcoMinimizado = computed(() => this.modo() !== 'celular' && this.preferencias().palco);

  recolherEsquerda(): void {
    this.alterar({ esquerda: true });
  }

  abrirEsquerda(): void {
    this.alterar({ esquerda: false });
  }

  recolherAgentes(): void {
    this.alterar({ agentes: true });
  }

  abrirAgentes(): void {
    this.alterar({ agentes: false });
  }

  recolherRolagens(): void {
    this.alterar({ rolagens: true });
  }

  abrirRolagens(): void {
    this.alterar({ rolagens: false });
  }

  abrirDireita(): void {
    this.alterar({ agentes: false, rolagens: false });
  }

  minimizarPalco(): void {
    this.alterar({ palco: true });
  }

  abrirPalco(): void {
    this.alterar({ palco: false });
  }

  private alterar(mudanca: Partial<PreferenciasCena>): void {
    const proximas = { ...this.preferencias(), ...mudanca };
    this.preferencias.set(proximas);
    try {
      globalThis.localStorage?.setItem(CHAVE_PREFERENCIAS, JSON.stringify(proximas));
    } catch {
      // Sem armazenamento, a escolha vale só até sair da tela.
    }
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
