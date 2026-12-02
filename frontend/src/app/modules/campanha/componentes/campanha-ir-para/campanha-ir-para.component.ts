import { Component, DestroyRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import type { CenaResumoDto } from '@contratados-rpg/shared/dtos/cena';
import { TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';

import { iconeTipoCena } from '../../../../shared/icone/icones-dominio';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { ColunaAcoesItem } from '../../../../shared/ui/coluna-acoes/coluna-acoes-item.component';
import { rotuloTipoCena } from '../../../cena/rotulos-cena';
import { CampanhaCenaAtivaService } from './campanha-cena-ativa.service';

/** Onde o usuário está agora — o item correspondente vem marcado (`aria-current="page"`). */
export type CampanhaIrParaAtual =
  | 'campanha'
  | 'cena'
  | 'cenas'
  | 'quadro'
  | 'biblioteca'
  | 'calendario'
  | 'iniciativa'
  | null;

/** Prévia do mestre (m8-04/m8): a coluna aponta para as rotas da prévia, nunca para as reais. */
export interface CampanhaIrParaPrevia {
  readonly tipo: 'jogador' | 'espectador';
  readonly usuarioAlvoId?: number;
}

/**
 * O andar "Ir para" da coluna de ações (ui-46): os lugares da campanha, **iguais em toda tela**
 * para o mesmo papel, com o lugar atual marcado. Vai dentro de
 * `<app-coluna-acoes-regiao tipo="ir-para">` (o host é `display: contents`, então os itens entram
 * direto na pilha do andar — e, no mobile, na barra de baixo).
 *
 * - Mestre: Campanha · Cena ao vivo · Cenas · Quadro · Biblioteca · Calendário.
 * - Jogador: Campanha · Cena ao vivo · Quadro · Biblioteca · Calendário.
 * - Espectador: Campanha · Cena atual (a Iniciativa do espectador, sempre presente) · Quadro ·
 *   Biblioteca · Calendário.
 *
 * "Cena ao vivo" só aparece com cena aberta. A Biblioteca abre o painel flutuante quando a tela o
 * tem (`bibliotecaAberta` não nulo) e vai para a página quando não tem. O Quadro (`quadro-02`)
 * leva cada papel à rota dele; o espectador o ganhou por decisão do autor, fora da tabela da
 * `ui-46`. Na prévia de espectador ele funciona, porque a rota do espectador tira os privados; na de
 * jogador fica indisponível, porque a rota responderia com o recorte do mestre.
 *
 * A cena ao vivo vem do consumidor quando ele já a tem (`cenaAtiva`); se ele passa `undefined`, o
 * componente a lê sozinho por `CampanhaCenaAtivaService`.
 */
@Component({
  selector: 'app-campanha-ir-para',
  imports: [ColunaAcoesItem, RouterLink, Tooltip],
  templateUrl: './campanha-ir-para.component.html',
  host: { style: 'display: contents' },
})
export class CampanhaIrPara {
  readonly campanhaId = input.required<number>();
  /** Aceita o valor do enum ou o literal no template (`papel="MESTRE"`). */
  readonly papel = input.required<`${TipoCampanhaMembroPapelEnum}`>();
  readonly atual = input<CampanhaIrParaAtual>(null);
  /** `undefined` = o componente lê sozinho; `null` = o consumidor sabe que não há cena aberta. */
  readonly cenaAtiva = input<CenaResumoDto | null | undefined>(undefined);
  /** `null` = a tela não tem o painel flutuante da Biblioteca, e o item navega para a página. */
  readonly bibliotecaAberta = input<boolean | null>(null);
  readonly previa = input<CampanhaIrParaPrevia | null>(null);

  readonly alternarBiblioteca = output<void>();

  private readonly cenaAtivaService = inject(CampanhaCenaAtivaService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly cenaLida = signal<CenaResumoDto | null>(null);
  private leitura: Subscription | null = null;

  protected readonly cena = computed(() => {
    const doConsumidor = this.cenaAtiva();
    return doConsumidor === undefined ? this.cenaLida() : doConsumidor;
  });

  protected readonly ehMestre = computed(() => this.papel() === TipoCampanhaMembroPapelEnum.MESTRE && !this.previa());
  protected readonly ehEspectador = computed(
    () => this.papel() === TipoCampanhaMembroPapelEnum.ESPECTADOR || this.previa()?.tipo === 'espectador',
  );

  protected readonly rotaCampanha = computed<readonly (string | number)[]>(() => {
    const id = this.campanhaId();
    const previa = this.previa();
    if (previa?.tipo === 'jogador') return ['/campanhas', id, 'previa', previa.usuarioAlvoId ?? ''];
    if (this.ehEspectador()) return ['/campanhas', id, 'espectador'];
    return ['/campanhas', id];
  });

  /** Destino de "Cena ao vivo" (mestre e jogador; o espectador tem "Iniciativa"). */
  protected readonly rotaCena = computed<readonly (string | number)[] | null>(() => {
    const cena = this.cena();
    if (!cena) return null;
    const id = this.campanhaId();
    const previa = this.previa();
    if (previa?.tipo === 'jogador') return ['/campanhas', id, 'previa', previa.usuarioAlvoId ?? '', 'investigacao'];
    // O jogador entra pelo resolvedor do hub, que leva à cena atual (`cena.routes.ts`).
    if (!this.ehMestre()) return ['/campanhas', id, 'cenas'];
    return ['/campanhas', id, 'cenas', cena.id];
  });

  protected readonly rotaQuadro = computed<readonly (string | number)[]>(() =>
    this.ehEspectador()
      ? ['/campanhas', this.campanhaId(), 'espectador', 'quadro']
      : ['/campanhas', this.campanhaId(), 'quadro'],
  );

  protected readonly rotaBiblioteca = computed<readonly (string | number)[]>(() =>
    this.ehEspectador()
      ? ['/campanhas', this.campanhaId(), 'espectador', 'documentos']
      : ['/campanhas', this.campanhaId(), 'documentos'],
  );

  protected readonly rotaCalendario = computed<readonly (string | number)[]>(() =>
    this.ehEspectador()
      ? ['/campanhas', this.campanhaId(), 'espectador', 'calendario']
      : ['/campanhas', this.campanhaId(), 'calendario'],
  );

  protected readonly iconeCena = computed(() => iconeTipoCena(this.cena()?.tipo));
  /** O tipo da cena ao vivo ("Investigação"); o tooltip acrescenta "ao vivo". */
  protected readonly rotuloCena = computed(() => {
    const tipo = this.cena()?.tipo;
    return tipo ? rotuloTipoCena(tipo) : 'Cena';
  });

  constructor() {
    // Só lê a cena quando o consumidor não a forneceu — e refaz se a campanha mudar.
    effect(() => {
      const precisaLer = this.cenaAtiva() === undefined;
      const id = this.campanhaId();
      const espectador = this.ehEspectador();
      untracked(() => this.observarCena(precisaLer ? id : null, espectador));
    });
    this.destroyRef.onDestroy(() => this.leitura?.unsubscribe());
  }

  private observarCena(campanhaId: number | null, espectador: boolean): void {
    this.leitura?.unsubscribe();
    this.leitura = null;
    if (campanhaId === null) return;
    this.leitura = this.cenaAtivaService
      .observar(campanhaId, espectador)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cena) => this.cenaLida.set(cena));
  }
}
