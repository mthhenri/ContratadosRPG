import { Component, inject, input, output, signal } from '@angular/core';

import { OverflowFade } from '../../../../shared/overflow-fade/overflow-fade.directive';
import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import {
  EspectadorFichaCard,
  type EspectadorFichaCardDados,
} from '../../../campanha/componentes/espectador-ficha-card/espectador-ficha-card.component';
import { CenaInvestigacaoLayout } from '../cena-investigacao/cena-investigacao-layout.service';

/** Defesas nos retratos: lembrado no navegador de quem olha. */
const CHAVE_DEFESAS = 'contratados-rpg:investigacao-defesas';

/**
 * A coluna "Mesa" da Investigação (mestre e espectador): agentes em grade de retratos e, ao lado ou
 * abaixo, o que o host projeta como rolagens (o mestre põe o rolador; o espectador, só o histórico).
 * Cada parte fecha pelo próprio botão no modo largo — o estado é do `CenaInvestigacaoLayout`, que a
 * tela provê.
 */
@Component({
  selector: 'app-cena-mesa',
  imports: [BotaoIcone, Esqueleto, EspectadorFichaCard, EstadoVazio, Icone, OverflowFade, Tooltip],
  templateUrl: './cena-mesa.component.html',
  styleUrl: './cena-mesa.component.scss',
  host: { '[class.cena-mesa--ao-lado]': 'layout.mesaAoLado()' },
})
export class CenaMesa {
  readonly agentes = input.required<readonly EspectadorFichaCardDados[]>();
  readonly carregando = input(false);
  /** Só o mestre abre a ficha pelo retrato. */
  readonly podeAbrirFicha = input(false);
  readonly textoSemAgentes = input('Nenhum agente na campanha ainda.');
  /** O topo das rolagens do host tem a direita livre (o "Rolagens públicas" do mestre). */
  readonly linhaLivreNasRolagens = input(false);

  readonly abrirFicha = output<EspectadorFichaCardDados>();

  protected readonly layout = inject(CenaInvestigacaoLayout);
  protected readonly mostrarDefesas = signal(lerDefesas());

  protected alternarDefesas(): void {
    const proximo = !this.mostrarDefesas();
    this.mostrarDefesas.set(proximo);
    try {
      globalThis.localStorage?.setItem(CHAVE_DEFESAS, String(proximo));
    } catch {
      // Sem armazenamento, a escolha vale só até sair da tela.
    }
  }
}

function lerDefesas(): boolean {
  try {
    return globalThis.localStorage?.getItem(CHAVE_DEFESAS) === 'true';
  } catch {
    return false;
  }
}
