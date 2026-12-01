import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { type Observable, of } from 'rxjs';

import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import { TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';

import { SessaoService } from '../../../../core/services/sessao.service';
import { TopbarContextoService } from '../../../../core/services/topbar-contexto.service';
import { CalculadoraFlutuante } from '../../../../shared/calculadora-flutuante/calculadora-flutuante.component';
import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { ColunaAcoesItem } from '../../../../shared/ui/coluna-acoes/coluna-acoes-item.component';
import { ColunaAcoesRegiao } from '../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component';
import { ColunaAcoes } from '../../../../shared/ui/coluna-acoes/coluna-acoes.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { CampanhaIrPara } from '../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component';
import { CampanhaService } from '../../../campanha/campanha.service';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { resolverFichaParaAbrir } from '../../../encontro/encontro-leitura.util';
import { FichaFlutuante } from '../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component';
import { FichaService } from '../../../ficha/ficha.service';
import { CadernoFlutuante } from '../../../pagina-caderno/caderno-flutuante.component';
import { QuadroTela } from '../../componentes/quadro-tela/quadro-tela.component';
import { QuadroStore } from '../../quadro.store';

/**
 * Quadro de investigação do mestre e do jogador (`quadro-02`) — `/campanhas/:campanhaId/quadro`.
 * Resolve o papel pela lista de campanhas (serve aos três: o espectador é levado à rota dele sem
 * bater num 403), monta a coluna de ações da campanha e entrega o quadro à `QuadroTela`.
 *
 * `?prender=<documentoId>` é o "Prender no quadro" da Biblioteca; `?pagina=<id>`, o "Ver no quadro"
 * do Caderno.
 */
@Component({
  selector: 'app-quadro-pagina',
  imports: [
    RouterLink,
    BibliotecaFlutuante,
    BotaoIcone,
    CadernoFlutuante,
    CalculadoraFlutuante,
    CampanhaIrPara,
    ColunaAcoes,
    ColunaAcoesItem,
    ColunaAcoesRegiao,
    Esqueleto,
    FichaFlutuante,
    Icone,
    QuadroTela,
    Tooltip,
  ],
  providers: [QuadroStore],
  templateUrl: './quadro.page.html',
  styleUrl: './quadro.page.scss',
})
export class QuadroPagina {
  private readonly rotaAtiva = inject(ActivatedRoute);
  private readonly roteador = inject(Router);
  private readonly campanhaService = inject(CampanhaService);
  private readonly fichaService = inject(FichaService);
  private readonly sessaoService = inject(SessaoService);
  private readonly topbarContexto = inject(TopbarContextoService);
  private readonly store = inject(QuadroStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly campanhaId = Number(this.rotaAtiva.snapshot.paramMap.get('campanhaId'));
  protected readonly campanhaNome = signal('');
  protected readonly papel = signal<TipoCampanhaMembroPapelEnum | null>(null);
  protected readonly membros = signal<readonly CampanhaMembroResumoDto[]>([]);
  protected readonly prenderDocumentoId = signal<number | null>(null);
  protected readonly focarPaginaId = signal<number | null>(null);
  protected readonly mostrarDocumentoId = signal<number | null>(null);
  protected readonly usuarioAtivoId = computed(() => this.sessaoService.usuario()?.id ?? null);
  protected readonly ehMestre = computed(
    () => this.papel() === TipoCampanhaMembroPapelEnum.MESTRE,
  );

  private readonly bibliotecaRef = viewChild<BibliotecaFlutuante>('biblioteca');
  private readonly calculadoraRef = viewChild<CalculadoraFlutuante>('calculadora');
  private readonly cadernoRef = viewChild<CadernoFlutuante>('caderno');
  private readonly fichaFlutuanteRef = viewChild<FichaFlutuante>('fichaFlutuante');

  protected readonly bibliotecaAberta = computed(
    () => this.bibliotecaRef()?.aberto() ?? false,
  );
  protected readonly calculadoraAberta = signal(false);
  protected readonly cadernoAberto = computed(() => this.cadernoRef()?.aberto() ?? false);

  constructor() {
    this.destroyRef.onDestroy(() => this.topbarContexto.limpar());

    this.rotaAtiva.queryParamMap.pipe(takeUntilDestroyed()).subscribe((parametros) => {
      const lerId = (nome: string): number | null => {
        const id = Number(parametros.get(nome));
        return Number.isInteger(id) && id > 0 ? id : null;
      };
      const pedido = lerId('prender');
      const pagina = lerId('pagina');
      this.prenderDocumentoId.set(pedido);
      this.focarPaginaId.set(pagina);
      this.mostrarDocumentoId.set(lerId('mostrar'));
      // No celular os painéis são folhas sobre tudo: fecham para o item aparecer.
      if (!globalThis.matchMedia?.('(max-width: 560px)').matches) return;
      if (pedido !== null && this.bibliotecaAberta()) this.alternarBiblioteca();
      if (pagina !== null && this.cadernoAberto()) this.alternarCaderno();
    });

    // Saindo antes da resposta, a página não inicia o quadro nem entra na sala.
    this.campanhaService.listarCampanhas().pipe(takeUntilDestroyed()).subscribe({
      next: (campanhas) => {
        const campanha = campanhas.find((item) => item.id === this.campanhaId);
        if (!campanha) {
          void this.roteador.navigate(['/campanhas'], { replaceUrl: true });
          return;
        }
        if (campanha.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) {
          void this.roteador.navigate(['/campanhas', this.campanhaId, 'espectador', 'quadro'], {
            replaceUrl: true,
          });
          return;
        }
        this.iniciar(campanha.papel, campanha.nome);
      },
      error: () => void this.roteador.navigate(['/campanhas'], { replaceUrl: true }),
    });
  }

  /** O pedido de prender já foi atendido: sai da URL, para não repetir ao recarregar. */
  protected limparPedido(): void {
    this.prenderDocumentoId.set(null);
    this.tirarDaUrl('prender');
  }

  /** "Ver no quadro" atendido. */
  protected limparPaginaPedida(): void {
    this.focarPaginaId.set(null);
    this.tirarDaUrl('pagina');
  }

  protected limparDocumentoMostrado(): void {
    this.mostrarDocumentoId.set(null);
    this.tirarDaUrl('mostrar');
  }

  private tirarDaUrl(parametro: 'prender' | 'pagina' | 'mostrar'): void {
    void this.roteador.navigate([], {
      relativeTo: this.rotaAtiva,
      queryParams: { [parametro]: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected alternarBiblioteca(): void {
    this.bibliotecaRef()?.alternar();
  }

  protected alternarCalculadora(): void {
    this.calculadoraRef()?.alternar();
  }

  protected alternarCaderno(): void {
    this.cadernoRef()?.alternar();
  }

  protected readonly descarregarNoCaderno = (paginaId: number): Observable<boolean> =>
    this.cadernoRef()?.descarregarPagina(paginaId) ?? of(true);

  protected abrirFichaDoCaderno(fichaId: number): void {
    this.fichaService.listarFichas(this.campanhaId).subscribe({
      next: (fichas) => {
        const tipo = fichas.find((ficha) => ficha.id === fichaId)?.tipo ?? null;
        const alvo = resolverFichaParaAbrir(fichaId, tipo, fichas);
        if (alvo) this.fichaFlutuanteRef()?.abrir(alvo);
      },
    });
  }

  private iniciar(papel: TipoCampanhaMembroPapelEnum, nome: string): void {
    this.papel.set(papel);
    this.campanhaNome.set(nome);
    this.topbarContexto.definir(nome);
    this.store.iniciar({
      campanhaId: this.campanhaId,
      leitor: { usuarioId: this.usuarioAtivoId() ?? 0, papel },
      rotaEspectador: false,
    });
    this.campanhaService
      .listarMembros(this.campanhaId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((membros) => this.membros.set(membros));
  }
}
