import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import type { CampanhaPainelEspectadorDto } from '@contratados-rpg/shared/dtos/campanha';
import type { CalendarioAnexoDto, CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';
import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import { TipoCalendarioAnexoEnum, TipoPaginaCadernoEnum } from '@contratados-rpg/shared/enums';
import { compararCalendarioData } from '@contratados-rpg/shared/validators';

import { SessaoService } from '../../../../core/services/sessao.service';
import { TopbarContextoService } from '../../../../core/services/topbar-contexto.service';
import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { ColunaAcoes } from '../../../../shared/ui/coluna-acoes/coluna-acoes.component';
import { ColunaAcoesRegiao } from '../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { Gaveta } from '../../../../shared/ui/gaveta/gaveta.component';
import { GradeCalendario } from '../../../../shared/ui/grade-calendario/grade-calendario.component';
import { MenuAcoes, type MenuAcoesItem } from '../../../../shared/ui/menu-acoes/menu-acoes.component';
import { Segmentado } from '../../../../shared/ui/segmentado/segmentado.component';
import { SegmentadoItem } from '../../../../shared/ui/segmentado/segmentado-item.component';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { CadernoFlutuante } from '../../../pagina-caderno/caderno-flutuante.component';
import { CampanhaService } from '../../../campanha/campanha.service';
import { CampanhaIrPara } from '../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component';
import { CalendarioAgenda } from '../../componentes/calendario-agenda/calendario-agenda.component';
import {
  CalendarioDia,
  type CalendarioDiaMenuEvento,
} from '../../componentes/calendario-dia/calendario-dia.component';
import {
  CalendarioAtrelarDialog,
  type CalendarioAtrelarAlvo,
} from '../../componentes/calendario-atrelar-dialog/calendario-atrelar-dialog.component';
import { CalendarioEventoForm } from '../../componentes/calendario-evento-form/calendario-evento-form.component';
import { CalendarioFaixaHoje } from '../../componentes/calendario-faixa-hoje/calendario-faixa-hoje.component';
import { CalendarioHojeDialog } from '../../componentes/calendario-hoje-dialog/calendario-hoje-dialog.component';
import { eventosParaFaixas, marcadoresDeAnexos } from '../../calendario-faixas';
import { CABECALHOS_DIA_SEMANA, rotuloData, rotuloMes } from '../../calendario-rotulos';
import { CalendarioService } from '../../calendario.service';
import { CalendarioStore } from '../../calendario.store';

/** Alvo do menu de contexto: um dia da grade ou um acontecimento. */
type AlvoMenu = { tipo: 'DIA'; data: string } | { tipo: 'EVENTO'; evento: CalendarioEventoDto };

/**
 * Calendário do mundo do jogo — `campanhas/:campanhaId/calendario` (mestre e jogador) e
 * `campanhas/:id/espectador/calendario`. Análogo aprovado: a página da Biblioteca (ui-47) — casca do
 * hub de cenas, coluna de ações e cabeçalho com voltar. Visão Mês (grade) e Agenda (lista), o dia
 * aberto ao lado (gaveta no celular) e o menu de ações no botão direito, no toque longo e no ⋯.
 *
 * Só orquestra: a leitura e o tempo real são do `CalendarioStore`, as regras de data e cor vêm de
 * `shared/validators` e a autoridade (permissão, ocultos) é do backend.
 */
@Component({
  selector: 'app-calendario-page',
  imports: [
    RouterLink,
    Icone,
    Botao,
    BotaoIcone,
    ColunaAcoes,
    ColunaAcoesRegiao,
    EstadoVazio,
    Esqueleto,
    Gaveta,
    GradeCalendario,
    MenuAcoes,
    Segmentado,
    SegmentadoItem,
    CampanhaIrPara,
    CalendarioAgenda,
    CalendarioAtrelarDialog,
    BibliotecaFlutuante,
    CadernoFlutuante,
    CalendarioDia,
    CalendarioEventoForm,
    CalendarioFaixaHoje,
    CalendarioHojeDialog,
  ],
  providers: [CalendarioStore],
  templateUrl: './calendario.page.html',
  styleUrl: './calendario.page.scss',
})
export class CalendarioPage {
  protected readonly store = inject(CalendarioStore);
  private readonly rotaAtiva = inject(ActivatedRoute);
  private readonly campanhaService = inject(CampanhaService);
  private readonly calendarioService = inject(CalendarioService);
  private readonly confirmacaoService = inject(ConfirmacaoService);
  private readonly topbarContexto = inject(TopbarContextoService);
  private readonly injector = inject(Injector);
  private readonly sessaoService = inject(SessaoService);

  private readonly painelEspectador = this.rotaAtiva.snapshot.data?.['painelEspectador'] as
    | CampanhaPainelEspectadorDto
    | undefined;
  protected readonly campanhaId = Number(
    this.rotaAtiva.snapshot.paramMap.get('campanhaId') ?? this.rotaAtiva.snapshot.paramMap.get('id'),
  );
  protected readonly ehEspectadorDaRota = this.painelEspectador !== undefined;
  protected readonly campanhaNome = signal(this.painelEspectador?.campanha.nome ?? '');

  /** Papel de quem olha: o espectador vem da rota; mestre e jogador, do que o backend liberou. */
  protected readonly papel = computed<'MESTRE' | 'JOGADOR' | 'ESPECTADOR'>(() => {
    if (this.ehEspectadorDaRota) {
      return 'ESPECTADOR';
    }
    return this.store.dados()?.podeAlterarHoje ? 'MESTRE' : 'JOGADOR';
  });
  protected readonly ehMestre = computed(() => this.papel() === 'MESTRE');
  protected readonly podeCriar = computed(() => this.store.dados()?.podeCriar ?? false);
  protected readonly voltarRota = this.ehEspectadorDaRota
    ? ['/campanhas', this.campanhaId, 'espectador']
    : ['/campanhas', this.campanhaId];

  protected readonly cabecalhos = CABECALHOS_DIA_SEMANA;
  protected readonly rotuloDia = rotuloData;
  protected readonly rotuloMesVisivel = computed(() => rotuloMes(this.store.ano(), this.store.mes()));

  /** Celular (até 560px): Agenda por padrão e o dia aberto numa gaveta. */
  protected readonly mobile = signal(false);
  protected readonly gavetaAberta = computed(() => this.mobile() && this.store.diaAberto() !== null);

  protected readonly faixas = computed(() =>
    eventosParaFaixas(this.store.eventos(), this.store.ano(), this.store.mes(), this.store.hoje()),
  );
  protected readonly marcadores = computed(() => {
    const dados = this.store.dados();
    return dados
      ? marcadoresDeAnexos(dados.eventos, dados.anexosDoDia, dados.inicioData, dados.fimData)
      : {};
  });

  protected readonly formularioAberto = signal(false);
  protected readonly eventoEmEdicao = signal<CalendarioEventoDto | null>(null);
  protected readonly dataDoFormulario = signal<string | null>(null);
  protected readonly hojeDialogAberto = signal(false);
  protected readonly atrelar = signal<{
    alvo: CalendarioAtrelarAlvo;
    aba: 'DOCUMENTO' | 'PAGINA';
    documentos: readonly number[];
    paginas: readonly number[];
  } | null>(null);

  /** Quem olha: o Caderno precisa do id para as páginas privadas. */
  protected readonly usuarioId = computed(() => this.sessaoService.usuario()?.id ?? null);
  protected readonly membros = signal<readonly CampanhaMembroResumoDto[]>([]);
  private readonly caderno = viewChild<CadernoFlutuante>('caderno');
  private readonly biblioteca = viewChild<BibliotecaFlutuante>('biblioteca');

  protected readonly itensMenu = signal<readonly MenuAcoesItem[]>([]);
  private alvoMenu: AlvoMenu | null = null;
  private readonly menu = viewChild<MenuAcoes>('menu');
  private readonly lateral = viewChild<ElementRef<HTMLElement>>('lateral');

  constructor() {
    effect(() => {
      const nome = this.campanhaNome();
      this.topbarContexto.definirCampanha(
        nome ? { id: this.campanhaId, nome, papel: this.papel() } : null,
      );
    });
    inject(DestroyRef).onDestroy(() => this.topbarContexto.limpar());
    this.observarViewport();
    effect(() => {
      if (this.store.diaAberto() !== null) {
        this.mostrarDiaEmpilhado();
      }
    });
    if (!this.ehEspectadorDaRota) {
      this.campanhaService
        .listarMembros(this.campanhaId)
        .pipe(catchError(() => of([])))
        .subscribe((membros) => this.membros.set(membros));
      // O espectador não pode chamar `recuperar` (403): o nome dele vem do resolver.
      this.campanhaService
        .recuperar(this.campanhaId)
        .pipe(catchError(() => of(null)))
        .subscribe((campanha) => {
          if (campanha) {
            this.campanhaNome.set(campanha.nome);
          }
        });
    }
    this.store.iniciar(this.campanhaId);
  }

  /**
   * No tablet (até 1080px) o dia aberto fica abaixo da grade; sem rolar, o clique pareceria não ter
   * efeito. No desktop ele é lateral e no celular é a gaveta, então nada a fazer.
   */
  private mostrarDiaEmpilhado(): void {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      this.mobile() ||
      !window.matchMedia('(max-width: 1080px)').matches
    ) {
      return;
    }
    afterNextRender(
      () => this.lateral()?.nativeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      { injector: this.injector },
    );
  }

  private observarViewport(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const consulta = window.matchMedia('(max-width: 560px)');
    this.mobile.set(consulta.matches);
    if (consulta.matches) {
      this.store.mudarModo('AGENDA');
    }
    const aoMudar = (evento: MediaQueryListEvent): void => this.mobile.set(evento.matches);
    consulta.addEventListener('change', aoMudar);
    inject(DestroyRef).onDestroy(() => consulta.removeEventListener('change', aoMudar));
  }

  // ── Navegação e dia aberto ─────────────────────────────────────────────────

  protected aoMesSolicitado(delta: -1 | 1): void {
    if (delta < 0) {
      this.store.mesAnterior();
    } else {
      this.store.mesSeguinte();
    }
  }

  protected aoFecharGaveta(aberta: boolean): void {
    if (!aberta) {
      this.store.fecharDia();
    }
  }

  protected abrirEventoDaFaixa(id: string | number): void {
    const evento = this.store.eventos().find((candidato) => candidato.id === id);
    if (!evento) {
      return;
    }
    const primeiro = this.store.primeiroDiaDoMes();
    this.store.abrirDia(compararCalendarioData(evento.inicioData, primeiro) < 0 ? primeiro : evento.inicioData);
  }

  protected abrirEventoDaAgenda(evento: CalendarioEventoDto): void {
    const hoje = this.store.hoje();
    const noPeriodo =
      hoje !== null &&
      compararCalendarioData(evento.inicioData, hoje) <= 0 &&
      compararCalendarioData(evento.fimData ?? evento.inicioData, hoje) >= 0;
    this.store.abrirDia(noPeriodo && hoje !== null ? hoje : evento.inicioData);
  }

  // ── Formulários ────────────────────────────────────────────────────────────

  protected novoEvento(data: string | null = this.store.diaAberto()): void {
    this.eventoEmEdicao.set(null);
    this.dataDoFormulario.set(data ?? this.store.hoje() ?? this.store.primeiroDiaDoMes());
    this.formularioAberto.set(true);
  }

  protected editarEvento(evento: CalendarioEventoDto): void {
    this.eventoEmEdicao.set(evento);
    this.formularioAberto.set(true);
  }

  protected aoSalvarFormulario(): void {
    this.formularioAberto.set(false);
    this.store.recarregar();
  }

  protected aoMudarHoje(): void {
    this.hojeDialogAberto.set(false);
    this.store.recarregar();
  }

  // ── Menu de ações (botão direito, toque longo e ⋯) ─────────────────────────

  protected abrirMenuDoDia(data: string, x: number, y: number): void {
    const itens: MenuAcoesItem[] = [];
    if (this.podeCriar()) {
      itens.push({ id: 'novo', rotulo: 'Novo acontecimento' });
    }
    if (this.podeCriar()) {
      itens.push(
        { id: 'atrelar-documento', rotulo: 'Atrelar documento…' },
        { id: 'atrelar-pagina', rotulo: 'Atrelar página do caderno…' },
      );
    }
    if (this.ehMestre()) {
      itens.push({ id: 'tornar-hoje', rotulo: 'Tornar hoje' });
    }
    this.abrirMenu({ tipo: 'DIA', data }, itens, x, y);
  }

  protected abrirMenuDoEvento(id: string | number, x: number, y: number): void {
    const evento = this.store.eventos().find((candidato) => candidato.id === id);
    if (!evento) {
      return;
    }
    const itens: MenuAcoesItem[] = [];
    if (this.podeCriar()) {
      itens.push(
        { id: 'atrelar-documento', rotulo: 'Atrelar documento…' },
        { id: 'atrelar-pagina', rotulo: 'Atrelar página do caderno…' },
      );
    }
    if (evento.editavel) {
      itens.push({ id: 'editar', rotulo: 'Editar' });
    }
    if (this.ehMestre()) {
      itens.push({ id: 'ocultar', rotulo: evento.oculto ? 'Revelar aos jogadores' : 'Ocultar dos jogadores' });
    }
    if (evento.editavel) {
      itens.push({ id: 'remover', rotulo: 'Remover', perigo: true });
    }
    this.abrirMenu({ tipo: 'EVENTO', evento }, itens, x, y);
  }

  protected aoMenuDoDiaAberto(posicao: { x: number; y: number }): void {
    const dia = this.store.diaAberto();
    if (dia !== null) {
      this.abrirMenuDoDia(dia, posicao.x, posicao.y);
    }
  }

  protected aoMenuDoEventoAberto(menu: CalendarioDiaMenuEvento): void {
    this.abrirMenuDoEvento(menu.id, menu.x, menu.y);
  }

  private abrirMenu(alvo: AlvoMenu, itens: MenuAcoesItem[], x: number, y: number): void {
    if (itens.length === 0) {
      return;
    }
    this.alvoMenu = alvo;
    this.itensMenu.set(itens);
    afterNextRender(() => this.menu()?.abrirContextual(x, y), { injector: this.injector });
  }

  protected aoEscolherAcao(acao: string): void {
    const alvo = this.alvoMenu;
    this.alvoMenu = null;
    if (alvo === null) {
      return;
    }
    if (alvo.tipo === 'DIA') {
      if (acao === 'novo') {
        this.novoEvento(alvo.data);
      } else if (acao === 'atrelar-documento' || acao === 'atrelar-pagina') {
        this.abrirAtrelar(
          { tipo: 'DIA', data: alvo.data, rotulo: rotuloData(alvo.data) },
          acao === 'atrelar-documento' ? 'DOCUMENTO' : 'PAGINA',
          this.store.anexosDeDia(alvo.data),
        );
      } else if (acao === 'tornar-hoje') {
        this.calendarioService
          .alterarHoje(this.campanhaId, alvo.data)
          .subscribe(() => this.store.recarregar());
      }
      return;
    }
    const { evento } = alvo;
    if (acao === 'atrelar-documento' || acao === 'atrelar-pagina') {
      this.abrirAtrelar(
        { tipo: 'EVENTO', eventoId: evento.id, rotulo: evento.titulo },
        acao === 'atrelar-documento' ? 'DOCUMENTO' : 'PAGINA',
        evento.anexos,
      );
    } else if (acao === 'editar') {
      this.editarEvento(evento);
    } else if (acao === 'ocultar') {
      this.calendarioService
        .alterarOcultoEvento(evento.id, !evento.oculto)
        .subscribe(() => this.store.recarregar());
    } else if (acao === 'remover') {
      void this.removerEvento(evento);
    }
  }

  protected aoFecharMenu(): void {
    // O alvo só é limpo na escolha: `escolheu` chega antes de `fechou` quando há uma ação.
  }

  private async removerEvento(evento: CalendarioEventoDto): Promise<void> {
    const confirmou = await this.confirmacaoService.confirmar({
      titulo: 'Remover acontecimento',
      mensagem: 'O acontecimento e os anexos presos a ele serão removidos do calendário.',
      entidade: evento.titulo,
      rotuloConfirmar: 'Remover',
    });
    if (confirmou) {
      this.calendarioService.excluirEvento(evento.id).subscribe(() => this.store.recarregar());
    }
  }

  // ── Anexos ─────────────────────────────────────────────────────────────────

  private abrirAtrelar(
    alvo: CalendarioAtrelarAlvo,
    aba: 'DOCUMENTO' | 'PAGINA',
    anexos: readonly CalendarioAnexoDto[],
  ): void {
    const ids = (tipo: TipoCalendarioAnexoEnum): number[] =>
      anexos
        .filter((anexo) => anexo.tipo === tipo && !anexo.bloqueado)
        .map((anexo) => (tipo === TipoCalendarioAnexoEnum.DOCUMENTO ? anexo.documentoId : anexo.paginaCadernoId))
        .filter((id): id is number => id !== null);
    this.atrelar.set({
      alvo,
      aba,
      documentos: ids(TipoCalendarioAnexoEnum.DOCUMENTO),
      paginas: ids(TipoCalendarioAnexoEnum.PAGINA_CADERNO),
    });
  }

  protected aoAtrelar(): void {
    this.atrelar.set(null);
    this.store.recarregar();
  }

  /** O clique no anexo abre o alvo na janela da Biblioteca ou do Caderno. */
  protected abrirAnexo(anexo: CalendarioAnexoDto): void {
    if (anexo.bloqueado) {
      return;
    }
    if (anexo.tipo === TipoCalendarioAnexoEnum.DOCUMENTO && anexo.documentoId !== null) {
      this.biblioteca()?.abrirDocumentoPorId(anexo.documentoId);
    } else if (anexo.paginaCadernoId !== null) {
      if (anexo.paginaTipo === TipoPaginaCadernoEnum.ESQUADRAO) {
        this.caderno()?.abrirPaginaDoEsquadrao(anexo.paginaCadernoId);
      } else {
        this.caderno()?.abrirPagina(anexo.paginaCadernoId);
      }
    }
  }

  protected async removerAnexo(anexo: CalendarioAnexoDto): Promise<void> {
    const confirmou = await this.confirmacaoService.confirmar({
      titulo: 'Remover anexo',
      mensagem: 'O anexo sai do calendário; o documento ou a página não são apagados.',
      entidade: anexo.bloqueado ? 'Anexo bloqueado' : (anexo.titulo ?? 'Anexo'),
      rotuloConfirmar: 'Remover',
    });
    if (confirmou) {
      this.calendarioService.excluirAnexo(anexo.id).subscribe(() => this.store.recarregar());
    }
  }
}
