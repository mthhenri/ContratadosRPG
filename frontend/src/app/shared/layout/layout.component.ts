import {
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';

import { LoadingService } from '../../core/services/loading.service';
import { PassagemSiteService } from '../../core/services/passagem-site.service';
import { SessaoService } from '../../core/services/sessao.service';
import { TopbarContextoService } from '../../core/services/topbar-contexto.service';
import { VersaoService } from '../../core/services/versao.service';
import { RegrasConsultaService } from '../../modules/regras/regras-consulta.service';
import { RegrasFlutuante } from '../../modules/regras/regras-flutuante.component';
import { ConfiguracoesTema } from '../configuracoes-tema/configuracoes-tema.component';
import { Icone } from '../icone/icone.component';
import { Marca } from '../marca/marca.component';
import { IndicadorTempoReal } from '../tempo-real/indicador-tempo-real.component';
import { Botao } from '../ui/botao/botao.component';
import { Confirmacao } from '../ui/confirmacao/confirmacao.component';
import { Notificacoes } from '../ui/notificacao/notificacao.component';

/**
 * Shell visual da aplicação: topbar institucional (direção "Barra de Comando" do handoff —
 * m2-09), indicador de carregamento global (alimentado pelo `loading.interceptor` via
 * `LoadingService`), fila de notificações (`app-notificacoes`, ui-02 — alimentada pelo
 * `error-handler.interceptor`) e o `router-outlet` onde as páginas são renderizadas. A topbar
 * reflete o estado de sessão (`SessaoService`, m2-06): entrar/registrar quando deslogado; nav
 * (Campanhas/Simulação) + dropdown de perfil quando logado. A simulacao permanece pública.
 */
@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Notificacoes,
    Confirmacao,
    ConfiguracoesTema,
    Icone,
    Marca,
    Botao,
    IndicadorTempoReal,
    RegrasFlutuante,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class Layout {
  protected readonly TipoUsuarioEnum = TipoUsuarioEnum;
  protected readonly loadingService = inject(LoadingService);
  protected readonly sessaoService = inject(SessaoService);
  protected readonly topbarContexto = inject(TopbarContextoService);
  protected readonly versaoService = inject(VersaoService);
  protected readonly regrasConsulta = inject(RegrasConsultaService);
  protected readonly passagemSite = inject(PassagemSiteService);
  private readonly router = inject(Router);
  private readonly urlAtual = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  // `read: ElementRef` explícito (ui-28): sem ele, `#perfilGatilho` passaria a resolver a
  // instância do componente `Botao` (agora que o botão leva `app-botao`), não o `ElementRef`
  // nativo que `fecharPerfilPeloTeclado` precisa para devolver o foco.
  private readonly perfilGatilho = viewChild<
    ElementRef<HTMLButtonElement>,
    ElementRef<HTMLButtonElement>
  >('perfilGatilho', { read: ElementRef });

  /** Se o dropdown de perfil está aberto (fecha só por botão/ação/`Escape` — mesmo padrão do tema
   *  quanto a não fechar por clique-fora; `Escape` é diferente porque é o que modal e painel de
   *  histórico já fazem, sem conflitar com essa decisão — ui-21). */
  protected readonly perfilAberto = signal(false);
  protected readonly rotaIsolada = computed(
    () => this.urlAtual().startsWith('/acesso-negado') || this.urlAtual().startsWith('/janela/'),
  );

  protected alternarPerfil(): void {
    this.perfilAberto.update((aberto) => !aberto);
  }

  protected fecharPerfil(): void {
    this.perfilAberto.set(false);
  }

  /** `Escape` fecha o dropdown de perfil e devolve o foco ao próprio gatilho (ui-21) — só age
   *  quando o dropdown está aberto, então não interfere com outro uso de `Escape` na página. */
  protected fecharPerfilPeloTeclado(): void {
    if (!this.perfilAberto()) {
      return;
    }
    this.fecharPerfil();
    this.perfilGatilho()?.nativeElement.focus();
  }

  /** Abre o site da 5.0.0 com a conta atual (m13-04). A recusa da API sai na notificação. */
  protected abrirSiteV5(): void {
    this.fecharPerfil();
    this.passagemSite.abrir();
  }

  /** Encerra a sessão e leva o usuário de volta à tela de login. */
  protected sair(): void {
    this.fecharPerfil();
    this.sessaoService.sair();
    void this.router.navigateByUrl('/login');
  }
}
