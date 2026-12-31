import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoadingService } from '../../core/services/loading.service';
import { SessaoService } from '../../core/services/sessao.service';
import { TopbarContextoService } from '../../core/services/topbar-contexto.service';
import { VersaoService } from '../../core/services/versao.service';
import { Confirmacao } from '../ui/confirmacao/confirmacao.component';
import { Notificacoes } from '../ui/notificacao/notificacao.component';
import { BarraCelular } from './barra-celular/barra-celular.component';
import { BarraLateral } from './barra-lateral/barra-lateral.component';
import type { ContextoNavegacao } from './navegacao/gavetas';

/** Onde o celular começa (`$bp-celular`). */
const LARGURA_CELULAR = '(max-width: 819px)';

/**
 * Moldura do site: a barra (lateral no computador, de cima e de baixo no celular), o indicador de
 * carregamento global, os avisos, as confirmações e o `router-outlet`. A barra reflete a sessão
 * (`SessaoService`) e o lugar onde a pessoa está (`TopbarContextoService`). No site da 5.0.0 ela só
 * mostra o que já existe (m13-01) e diz com que regras a pessoa está.
 */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, Notificacoes, Confirmacao, BarraCelular, BarraLateral],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
  host: { '[class.sem-barra]': 'rotaIsolada() || rotaSemBarra()' },
})
export class Layout {
  protected readonly loadingService = inject(LoadingService);
  private readonly sessaoService = inject(SessaoService);
  private readonly topbarContexto = inject(TopbarContextoService);
  private readonly versaoService = inject(VersaoService);
  protected readonly versaoRegras = environment.versaoRegras;
  private readonly router = inject(Router);
  private readonly urlAtual = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly rotaIsolada = computed(
    () => this.urlAtual().startsWith('/acesso-negado') || this.urlAtual().startsWith('/janela/'),
  );

  // Login e criar conta ocupam a tela inteira, mas os avisos continuam aparecendo.
  protected readonly rotaSemBarra = computed(() => /^\/(login|registro)(\?|$)/.test(this.urlAtual()));

  // Só uma das barras existe de cada vez, para o aviso e o painel de tema não se repetirem.
  protected readonly celular = signal(false);

  protected readonly navegacao = computed((): ContextoNavegacao => ({
    usuario: this.sessaoService.usuario(),
    campanha: this.topbarContexto.campanha(),
    ficha: this.topbarContexto.ficha(),
    acoesFicha: this.topbarContexto.acoesFicha(),
    versao: this.versaoService.versao,
    versaoNova: this.versaoService.versaoNova(),
  }));

  constructor() {
    const consulta = globalThis.matchMedia?.(LARGURA_CELULAR);
    if (!consulta) return;
    this.celular.set(consulta.matches);
    const acompanhar = (evento: MediaQueryListEvent) => this.celular.set(evento.matches);
    consulta.addEventListener?.('change', acompanhar);
    inject(DestroyRef).onDestroy(() => consulta.removeEventListener?.('change', acompanhar));
  }

  /** Encerra a sessão e leva o usuário de volta à tela de login. */
  protected sair(): void {
    this.sessaoService.sair();
    void this.router.navigateByUrl('/login');
  }
}
