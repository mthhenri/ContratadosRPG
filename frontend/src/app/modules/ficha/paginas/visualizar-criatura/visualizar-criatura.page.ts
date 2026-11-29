import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, filter, finalize, firstValueFrom, map, of, switchMap } from 'rxjs';

import { TipoCampanhaMembroPapelEnum, TipoFichaEnum } from '@contratados-rpg/shared/enums';
import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type { FichaAcessoResumoDto, FichaCriaturaRecuperadaDto } from '@contratados-rpg/shared/dtos/ficha';
import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';

import { BandejaDadosService } from '../../../../shared/bandeja-dados/bandeja-dados.service';
import { CalculadoraFlutuante } from '../../../../shared/calculadora-flutuante/calculadora-flutuante.component';
import { CadernoFlutuante } from '../../../pagina-caderno/caderno-flutuante.component';
import { HistoricoRolagensSidebar } from '../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component';
import { HistoricoRolagensJanelaService } from '../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service';
import { AnotacoesJanelaService } from '../../anotacoes-janela.service';
import { Icone } from '../../../../shared/icone/icone.component';
import { AvisoNaoSalvo } from '../../componentes/aviso-nao-salvo/aviso-nao-salvo.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { ColunaAcoes } from '../../../../shared/ui/coluna-acoes/coluna-acoes.component';
import { ColunaAcoesItem } from '../../../../shared/ui/coluna-acoes/coluna-acoes-item.component';
import { ColunaAcoesRegiao } from '../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component';
import { CampanhaIrPara } from '../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { Modal } from '../../../../shared/ui/modal/modal.component';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import { ExportarFichaJson } from '../../componentes/exportar-ficha-json/exportar-ficha-json.component';
import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { TopbarContextoService } from '../../../../core/services/topbar-contexto.service';
import { CampanhaService } from '../../../campanha/campanha.service';
import { FichaService } from '../../ficha.service';
import { revalidarLeituraFicha } from "../../ficha-leitura-revalidar";
import { FichaEdicaoCriaturaService } from '../../ficha-edicao-criatura.service';
import { FichaRolagemRegistroService } from '../../ficha-rolagem-registro.service';
import { lerParamRota } from '../../ler-param-rota';
import { mesclarDocumento } from '../../mesclar-ficha';
import { RolagemService } from '../../rolagem.service';

import { CriaturaEsqueleto } from '../../componentes/criatura-esqueleto/criatura-esqueleto.component';
import { CriaturaVisualizacao } from '../../componentes/criatura-visualizacao/criatura-visualizacao.component';

/** Tamanho de página do histórico de rolagens da barra lateral. */
const ITENS_POR_PAGINA_HISTORICO = 20;

/**
 * A **ficha de criatura** numa tela só (m4-04b) — mirror de `FichaVisualizar` (m3-07), mas para
 * `FichaCriaturaRecuperadaDto`: edição no próprio lugar via `CriaturaVisualizacao`, sem abas (o
 * documento cabe numa coluna rolável).
 *
 * **Duas rotas, um componente (m4-11).** Como `FichaVisualizar`: sob
 * `/campanhas/:campanhaId/criatura/:id`, `campanhaId` vem do parâmetro de rota (síncrono); sob
 * `/fichas/criatura/:id` (acervo, sem `:campanhaId` na URL) só se resolve **depois** da ficha
 * carregar, lendo `ficha.campanhaId` do próprio payload (`null` para uma criatura solta). Sem
 * campanha (solta, ou ainda carregando sob a rota do acervo) não há membros a buscar —
 * `ehMestre()` cai em `false` naturalmente e a gestão de acesso vira dono-apenas.
 */
@Component({
  selector: 'app-criatura-visualizar',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    Botao,
    BotaoIcone,
    ColunaAcoes,
    ColunaAcoesItem,
    Icone,
    AvisoNaoSalvo,
    CriaturaEsqueleto,
    CriaturaVisualizacao,
    CalculadoraFlutuante,
    CadernoFlutuante,
    HistoricoRolagensSidebar,
    Tooltip,
    Modal,
    ExportarFichaJson,
    ColunaAcoesRegiao, CampanhaIrPara,
  ],
  providers: [FichaEdicaoCriaturaService, FichaRolagemRegistroService],
  templateUrl: './visualizar-criatura.page.html',
  styleUrl: './visualizar-criatura.page.scss',
})
export class CriaturaVisualizar {
  private leituraNegada = false;
  protected readonly janelaHistorico = inject(HistoricoRolagensJanelaService);
  protected readonly janelaAnotacoes = inject(AnotacoesJanelaService);
  private readonly cadernoRef = viewChild(CadernoFlutuante);
  /** Caderno aberto (mesmo minimizado) — marca o item "Caderno" da coluna de ações. */
  protected readonly cadernoAberto = computed(() => this.cadernoRef()?.aberto() ?? false);
  private readonly fichaService = inject(FichaService);
  protected readonly fichaEdicao = inject(FichaEdicaoCriaturaService);
  /** Texto do estado de persistência no cabeçalho (mesmas palavras da ficha de NPC). */
  protected readonly textoPersistencia = computed(() => {
    const estado = this.fichaEdicao.estadoPersistencia();
    if (estado === 'salvando') return 'Salvando…';
    if (estado === 'erro') return 'Não salvo';
    return 'Salvo';
  });
  private readonly fichaRolagemRegistro = inject(FichaRolagemRegistroService);
  private readonly campanhaService = inject(CampanhaService);
  private readonly rolagemService = inject(RolagemService);
  private readonly sessaoService = inject(SessaoService);
  private readonly tempoRealService = inject(TempoRealService);
  private readonly topbarContexto = inject(TopbarContextoService);
  private readonly bandejaDados = inject(BandejaDadosService);
  private readonly notificacaoService = inject(NotificacaoService);
  private readonly confirmacaoService = inject(ConfirmacaoService);
  private readonly rotaAtiva = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** `campanhaId` da rota-pai (`/campanhas/:campanhaId/criatura/:id`), ou `null` sob `/fichas/criatura/:id`. */
  private readonly campanhaIdRota = lerParamRota(this.rotaAtiva, 'campanhaId');
  protected readonly fichaId = Number(lerParamRota(this.rotaAtiva, 'id'));
  protected readonly TipoFichaEnum = TipoFichaEnum;

  /**
   * `campanhaId` efetivo (m4-11): sob a rota campanha-scoped, conhecido de imediato; sob
   * `/fichas/criatura/:id`, `null` até a ficha carregar — o `constructor` então o resolve do
   * próprio payload (`ficha.campanhaId`).
   */
  protected readonly campanhaId = signal<number | null>(
    this.campanhaIdRota !== null ? Number(this.campanhaIdRota) : null,
  );

  protected readonly carregando = signal(true);
  protected readonly ficha = signal<FichaCriaturaRecuperadaDto | null>(null);
  /** Nome da campanha no cabeçalho — mesmo padrão de `FichaVisualizar.campanhaNome`; ficha solta não o resolve. */
  protected readonly campanhaNome = signal<string | null>(null);
  /** `protected` (não `private`): o Caderno da campanha (`app-caderno-flutuante`) precisa da lista
   * de membros pra montar a página de Esquadrão — mesma exposição de `FichaVisualizar.membros`. */
  protected readonly membros = signal<CampanhaMembroResumoDto[]>([]);
  protected readonly acessos = signal<FichaAcessoResumoDto[]>([]);

  protected readonly usuarioAtivoId = computed(() => this.sessaoService.usuario()?.id ?? 0);

  /** Histórico de rolagens desta ficha (barra lateral do cabeçalho, gatilho D20) — mesmo padrão de `FichaVisualizar`. */
  protected readonly historicoRolagens = signal<readonly RolagemResumoDto[]>([]);
  protected readonly historicoCarregando = signal(true);
  protected readonly historicoCarregandoMais = signal(false);
  protected readonly historicoTemMais = signal(false);
  private readonly historicoPagina = signal(0);

  /** P-021: botão "Abrir calculadora" de dentro do painel do histórico (só existe no mobile). */
  protected readonly calculadoraAberta = signal(false);
  /** Painel flutuante de Anotações (pedido do autor) — mesmo padrão de `FichaVisualizar`. */
  protected readonly anotacoesAbertas = signal(false);
  /** `false` até o primeiro clique em "Caderno" — mesmo padrão preguiçoso de `FichaVisualizar`
   * (o Caderno da campanha só monta quando alguém pede, evitando buscar página nenhuma à toa). */
  protected readonly cadernoHabilitado = signal(false);
  /** A página reserva a faixa da direita enquanto o histórico está aberto. */
  protected readonly historicoSidebarAberto = signal(false);

  /**
   * Com as anotações abertas em janela externa (I-027), o painel local fica fora da tela e o item
   * da coluna foca a janela em vez de alternar o painel; fechar a janela devolve o painel.
   */
  protected alternarAnotacoes(): void {
    if (this.janelaAnotacoes.estaAberta(this.fichaId)) {
      this.janelaAnotacoes.abrir(this.fichaId, 'criatura');
      return;
    }
    this.anotacoesAbertas.update((abertas) => !abertas);
  }

  protected alternarHistoricoSidebar(): void {
    if (this.janelaHistorico.estaAbertaFicha(this.fichaId)) {
      this.janelaHistorico.abrirFicha(this.fichaId, 'criatura');
      return;
    }
    this.historicoSidebarAberto.update((aberto) => !aberto);
  }

  /** Rolagens desta tela ainda em voo no REST (m3-77) — ver `onRolagemRemota`. */
  private rolagensLocaisEmVoo = 0;

  /** Dialog de gestão de acesso aberta. */
  protected readonly dialogAcesso = signal(false);

  /** Membro selecionado para receber acesso (Reactive Forms — sem `ngModel`). */
  protected readonly membroParaConceder = new FormControl<number | null>(null);
  protected readonly concedendo = signal(false);
  /** `usuarioId` cuja revogação está em voo (para desabilitar só a linha correspondente). */
  protected readonly revogando = signal<number | null>(null);

  /** `true` quando o usuário autenticado é o dono (criador) desta criatura. */
  protected readonly ehDono = computed(
    () => this.ficha()?.usuarioId === this.sessaoService.usuario()?.id,
  );

  /** `true` quando o usuário autenticado é o `MESTRE` desta campanha (deriva dos membros). */
  protected readonly ehMestre = computed(() => {
    const usuarioId = this.sessaoService.usuario()?.id;
    return this.membros().some(
      (membro) =>
        membro.usuarioId === usuarioId && membro.papel === TipoCampanhaMembroPapelEnum.MESTRE,
    );
  });

  /** Dono ou mestre: pode editar e gerir o acesso (§14). Só apresentação — o backend arbitra. */
  protected readonly podeGerenciar = computed(() => this.ehDono() || this.ehMestre());

  /** Membros elegíveis a receber acesso: exclui o dono (já vê), o mestre (já vê tudo) e quem já tem concessão ativa. */
  protected readonly membrosElegiveis = computed<readonly CampanhaMembroResumoDto[]>(() => {
    const fichaAtual = this.ficha();
    const jaConcedido = new Set(this.acessos().map((acesso) => acesso.usuarioId));
    return this.membros().filter(
      (membro) =>
        membro.usuarioId !== fichaAtual?.usuarioId &&
        membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE &&
        !jaConcedido.has(membro.usuarioId),
    );
  });

  constructor() {
    // Slot de contexto da topbar (ui-21) — some ao sair da tela, como `tempoRealService.sairSala*`.
    this.destroyRef.onDestroy(() => this.topbarContexto.limpar());

    this.carregarHistoricoPagina(1);

    // Sob `/fichas/criatura/:id` (sem `:campanhaId` na URL), o `campanhaId` só é conhecido depois
    // da ficha carregar (m4-11) — daí a ficha vir primeiro e os membros serem buscados só quando
    // há campanha (`switchMap` para `of([])` sem ela: criatura solta, ou ainda sem sala).
    this.fichaService
      .recuperarFichaCriatura(this.fichaId)
      .pipe(
        switchMap((ficha) => {
          const campanhaId = this.campanhaIdRota !== null ? Number(this.campanhaIdRota) : ficha.campanhaId;
          this.campanhaId.set(campanhaId);
          if (campanhaId !== null) {
            this.campanhaService
              .recuperarCampanha(campanhaId)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({ next: (campanha) => this.campanhaNome.set(campanha.nome) });
          }
          const membros$ =
            campanhaId !== null ? this.campanhaService.listarMembros(campanhaId) : of([]);
          return membros$.pipe(map((membros) => ({ ficha, membros })));
        }),
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ ficha, membros }) => {
          if (this.leituraNegada) return;
          this.ficha.set(ficha);
          this.fichaEdicao.definirBase(ficha);
          this.membros.set(membros);
          // Slot de contexto da topbar (ui-21): dizer em qual ficha o usuário está agora.
          this.topbarContexto.definir(ficha.nome);
          if (this.podeGerenciar()) {
            this.carregarAcessos();
          }

          // Tempo real de rolagem (m3-77): ver o mesmo bloco em `FichaVisualizar` — rolagem de
          // ficha com campanha só chega em `campanha:<id>`, então entra nela também; ficha solta
          // já basta a sala `ficha:<id>` de sempre.
          const campanhaId = this.campanhaId();
          if (campanhaId !== null) {
            this.tempoRealService.entrarSalaCampanha(campanhaId);
            this.destroyRef.onDestroy(() => this.tempoRealService.sairSalaCampanha(campanhaId));
          }
        },
      });

    this.fichaEdicao.inicializar(this.ficha, () => this.fichaId);

    // `true` — rolagens de criatura nascem ocultas (privadas): os jogadores não podem ver os
    // testes/danos da Ameaça, diferente da ficha de jogador (default público).
    this.fichaRolagemRegistro.inicializar(() => this.fichaId, true);
    this.fichaRolagemRegistro.registrada$
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (rolagem) => this.onRolagemRegistrada(rolagem) });

    // Contagem de rolagens locais em voo (m3-77) — ver `onRolagemRemota` em `FichaVisualizar`.
    this.fichaRolagemRegistro.enviando$
      .pipe(takeUntilDestroyed())
      .subscribe({ next: () => this.rolagensLocaisEmVoo++ });
    this.fichaRolagemRegistro.finalizada$
      .pipe(takeUntilDestroyed())
      .subscribe({ next: () => (this.rolagensLocaisEmVoo = Math.max(0, this.rolagensLocaisEmVoo - 1)) });

    this.tempoRealService.conectar();
    this.tempoRealService.entrarSalaFicha(this.fichaId);
    this.destroyRef.onDestroy(() => this.tempoRealService.sairSalaFicha(this.fichaId));

    // `TempoRealService.fichaAlterada$` é tipado para `FichaAlteradaDto` (jogador) — o mesmo canal
    // WS (`ficha:alterada`, sala `ficha:<id>`) carrega o payload de criatura sem distinção de tipo
    // no gateway (`campanhaGateway.emitirFichaAlterada`, reusado por `alterarFichaCriatura` no
    // backend); a fronteira de tipo é só de apresentação, resolvida aqui com o mesmo cast em duas
    // etapas que o backend já usa nessa mesma fronteira (`ficha.service.ts`, `alterarFichaCriatura`).
    // O broadcast omite `anotacoes` (§14); o mestre busca o documento completo pelo REST —
    // absorver o payload apagaria as anotações da tela (P-080), mesmo racional de `FichaVisualizar`.
    this.tempoRealService.fichaAlterada$
      .pipe(
        filter((ficha) => ficha.id === this.fichaId),
        map((fichaAlterada) => fichaAlterada as unknown as FichaCriaturaRecuperadaDto),
        switchMap((fichaAlterada) =>
          this.podeGerenciar()
            ? this.fichaService
                .recuperarFichaCriatura(this.fichaId)
                .pipe(catchError(() => of(fichaAlterada)))
            : of(fichaAlterada),
        ),
        takeUntilDestroyed(),
      )
      .subscribe({ next: (fichaAlterada) => this.absorverRemoto(fichaAlterada) });

    this.tempoRealService.acessoRevogado$
      .pipe(
        filter(
          (evento) =>
            evento.fichaId === this.fichaId &&
            evento.usuarioId === this.sessaoService.usuario()?.id &&
            !this.podeGerenciar(),
        ),
        takeUntilDestroyed(),
      )
      .subscribe({ next: () => this.expulsar() });

    // Rolagem feita por outro caminho (m3-77) — mesmo racional de `FichaVisualizar`.
    this.tempoRealService.rolagemRegistrada$
      .pipe(
        filter((rolagem) => rolagem.fichaId === this.fichaId),
        takeUntilDestroyed(),
      )
      .subscribe({ next: (rolagem) => this.onRolagemRemota(rolagem) });

    // Rolagem excluída por um ADMIN (I-033): sai do histórico da barra lateral.
    this.tempoRealService.rolagemExcluida$
      .pipe(
        filter((excluida) => excluida.fichaId === this.fichaId),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (excluida) =>
          this.historicoRolagens.update((atuais) => atuais.filter((rolagem) => rolagem.id !== excluida.id)),
      });

    // `reconexao$` (P-083): só reconexões futuras à montagem, nunca uma já ocorrida antes de
    // abrir a ficha.
    this.tempoRealService.reconexao$.pipe(
      revalidarLeituraFicha(
        () => this.fichaService.recuperarFichaCriatura(this.fichaId),
        () => this.expulsar(),
      ),
      takeUntilDestroyed(),
    ).subscribe({ next: (ficha) => this.absorverRemoto(ficha) });
  }

  /**
   * Absorve um documento vindo do servidor (broadcast `ficha:alterada` ou refetch de reconexão).
   * Sem edição local pendente, substitui o estado; com edição pendente, mescla campo a campo
   * (`mesclarDocumento`) — mesmo racional de `FichaVisualizar.absorverRemoto` (m3-17).
   */
  private absorverRemoto(remoto: FichaCriaturaRecuperadaDto): void {
    if (this.leituraNegada) return;
    const base = this.fichaEdicao.fichaBase();
    const local = this.ficha();

    this.ficha.set(
      this.fichaEdicao.edicaoPendente() && base && local
        ? mesclarDocumento(base, local, remoto)
        : remoto,
    );
    this.fichaEdicao.definirBase(remoto);
  }

  /** Redireciona pra fora da tela após a revogação do próprio acesso, com um toast avisando o motivo. */
  private expulsar(): void {
    if (this.leituraNegada) return;
    this.leituraNegada = true;
    this.ficha.set(null);
    this.fichaEdicao.definirBase(null);
    this.historicoRolagens.set([]);
    this.bandejaDados.limpar();
    this.topbarContexto.limpar();
    this.notificacaoService.notificar({
      severidade: 'aviso',
      resumo: 'Acesso revogado',
      detalhe: 'Seu acesso a esta ficha foi revogado.',
    });
    void this.router.navigate(this.rotaDeSaida());
  }

  /** Rota de saída da tela (expulsão/exclusão, m4-11): a campanha atual, ou o acervo sem ela. */
  private rotaDeSaida(): (string | number)[] {
    const campanhaId = this.campanhaId();
    return campanhaId !== null ? ['/campanhas', campanhaId] : ['/fichas'];
  }

  /** Abre/alterna o Caderno da campanha — mesmo padrão preguiçoso de `FichaVisualizar.
   * alternarCaderno`: a 1ª chamada monta `app-caderno-flutuante` (`cadernoHabilitado`) e abre
   * (`setTimeout` — o `@if` do template só cria o `viewChild` no próximo ciclo); daí em diante só
   * alterna a janela já montada. */
  protected alternarCaderno(): void {
    if (!this.cadernoHabilitado()) {
      this.cadernoHabilitado.set(true);
      setTimeout(() => this.cadernoRef()?.abrir());
      return;
    }
    this.cadernoRef()?.alternar();
  }

  /** Alterna a visibilidade da criatura (`oculta`) direto pelo menu — sem confirmação (m4-09 trata a revelação pro jogador). */
  protected alternarOculta(): void {
    const fichaAtual = this.ficha();
    if (fichaAtual) {
      this.fichaEdicao.ajustarOculta(!fichaAtual.oculta);
    }
  }

  /**
   * Visibilidade das rolagens desta criatura (Teste/Dano/Crítico) — distinto de `oculta`/
   * `alternarOculta` acima, que é a visibilidade da **ficha inteira**. `FichaRolagemRegistroService`
   * é provido nesta página (`providers`) e injetado também em `CriaturaVisualizacao`, então os dois
   * compartilham a mesma instância sem precisar de `@Input`/`@Output` — a página passou a ser dona
   * do toggle (criatura-visualizacao-shell-ui34, migrado de `CriaturaVisualizacao`); o componente
   * ainda lê `rolagemOculta()` pra si (privacidade das rolagens que ele mesmo executa, e o selo
   * só-leitura no cabeçalho de Identidade).
   */
  protected rolagemOculta(): boolean {
    return this.fichaRolagemRegistro.oculta();
  }

  /** Só ocultar → revelar pede confirmação (ui-15) — revelar de propósito, ex.: "susto" de rolar
   * publicamente pros jogadores verem, é uma decisão deliberada; voltar a ocultar não precisa de
   * trava. Não é destrutivo (reversível a qualquer momento) — `severidade: 'padrao'`. */
  protected alternarRolagemOculta(): void {
    if (!this.fichaRolagemRegistro.oculta()) {
      this.fichaRolagemRegistro.alternarOculta();
      return;
    }
    this.confirmacaoService
      .confirmar({
        titulo: 'Tornar rolagens públicas?',
        mensagem:
          'A partir de agora, os testes e danos rolados desta criatura ficam visíveis pros jogadores.',
        severidade: 'padrao',
        rotuloConfirmar: 'Tornar pública',
      })
      .then((confirmado) => {
        if (confirmado) {
          this.fichaRolagemRegistro.alternarOculta();
        }
      });
  }

  /** Abre a dialog de gestão de acesso (a partir do menu). */
  protected abrirAcesso(): void {
    this.dialogAcesso.set(true);
  }

  /** Fecha a dialog de gestão de acesso. */
  protected fecharAcesso(): void {
    this.dialogAcesso.set(false);
  }

  /** Confirmação de exclusão aberta — marca o item "Excluir ficha" da coluna de ações. */
  protected readonly confirmandoExclusao = signal(false);

  /** Pede confirmação (ui-15) e exclui a criatura (soft delete no backend, só dono/mestre — §14) —
   *  a partir do menu. `aoConfirmar` mantém o diálogo aberto com "Confirmar exclusão" em
   *  carregando até a chamada terminar, mesmo efeito visual do dialog hand-rolled anterior. */
  protected abrirExclusao(): void {
    const nome = this.ficha()?.nome;
    if (this.confirmandoExclusao()) {
      return;
    }
    this.confirmandoExclusao.set(true);
    void this.confirmacaoService
      .confirmar({
        titulo: 'Excluir ficha',
        mensagem: nome
          ? `Excluir ${nome}? Esta ação não pode ser desfeita.`
          : 'Excluir esta ficha? Esta ação não pode ser desfeita.',
        entidade: nome,
        severidade: 'perigo',
        rotuloConfirmar: 'Confirmar exclusão',
        aoConfirmar: () => firstValueFrom(this.fichaService.excluirFicha(this.fichaId)),
      })
      .then((confirmado) => {
        if (confirmado) {
          void this.router.navigate(this.rotaDeSaida());
        }
      })
      .finally(() => this.confirmandoExclusao.set(false));
  }

  /** Busca uma página do histórico de rolagens e acrescenta ao final. */
  private carregarHistoricoPagina(pagina: number): void {
    const marcarCarregando = pagina === 1 ? this.historicoCarregando : this.historicoCarregandoMais;
    marcarCarregando.set(true);
    this.rolagemService
      .listarPorFicha(this.fichaId, pagina, ITENS_POR_PAGINA_HISTORICO)
      .subscribe({
        next: (paginado) => {
          if (this.leituraNegada) return;
          this.historicoRolagens.update((atuais) =>
            pagina === 1 ? paginado.itens : [...atuais, ...paginado.itens],
          );
          this.historicoPagina.set(paginado.paginaAtual);
          this.historicoTemMais.set(paginado.paginaAtual < paginado.totalPaginas);
          marcarCarregando.set(false);
        },
        error: () => marcarCarregando.set(false),
      });
  }

  /** "Carregar mais" da barra lateral de histórico. */
  protected carregarMaisHistorico(): void {
    if (this.historicoCarregandoMais() || !this.historicoTemMais()) {
      return;
    }
    this.carregarHistoricoPagina(this.historicoPagina() + 1);
  }

  /** Prepend local — uma rolagem feita nesta tela aparece na hora no topo da barra lateral. */
  private onRolagemRegistrada(rolagem: RolagemResumoDto): void {
    if (this.leituraNegada) return;
    this.historicoRolagens.update((atuais) =>
      atuais[0]?.id === rolagem.id ? atuais : [rolagem, ...atuais],
    );
  }

  /**
   * Rolagem chegada por `rolagemRegistrada$` (m3-77) — mesmo racional de `FichaVisualizar.
   * onRolagemRemota`: reusa `onRolagemRegistrada` pro prepend (dedupe pelo topo do array) e só
   * abre a bandeja quando a rolagem não é provavelmente a própria (já no histórico, ou uma
   * rolagem desta tela ainda em voo no REST — o eco do broadcast pode chegar antes da resposta
   * HTTP, confirmado ao vivo).
   */
  private onRolagemRemota(rolagem: RolagemResumoDto): void {
    if (this.leituraNegada) return;
    const jaConhecida = this.historicoRolagens().some((existente) => existente.id === rolagem.id);
    const provavelmenteMinha = this.rolagensLocaisEmVoo > 0;
    this.onRolagemRegistrada(rolagem);
    if (jaConhecida || provavelmenteMinha) {
      return;
    }
    this.bandejaDados.mostrar({
      rotulo: rolagem.rotulo,
      resultado: rolagem.resultado,
      corFicha: rolagem.corFicha,
      visibilidade: rolagem.visibilidade,
    });
  }

  /** (Re)carrega as concessões ativas da ficha — usado no boot e após conceder/revogar. */
  private carregarAcessos(): void {
    this.fichaService
      .listarAcessos(this.fichaId)
      .subscribe({ next: (acessos) => this.acessos.set(acessos) });
  }

  /** Concede a visualização ao membro selecionado e recarrega a lista de acessos. */
  protected conceder(): void {
    const usuarioId = this.membroParaConceder.value;
    if (usuarioId === null || this.concedendo()) {
      return;
    }
    this.concedendo.set(true);
    this.fichaService
      .concederAcesso(this.fichaId, usuarioId)
      .pipe(finalize(() => this.concedendo.set(false)))
      .subscribe({
        next: () => {
          this.membroParaConceder.reset(null);
          this.carregarAcessos();
        },
      });
  }

  /** Revoga a visualização de um membro e recarrega a lista de acessos. */
  protected revogar(usuarioId: number): void {
    if (this.revogando() !== null) {
      return;
    }
    this.revogando.set(usuarioId);
    this.fichaService
      .revogarAcesso(this.fichaId, usuarioId)
      .pipe(finalize(() => this.revogando.set(null)))
      .subscribe({
        next: () => this.carregarAcessos(),
      });
  }
}
