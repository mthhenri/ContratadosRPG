import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { type Observable, firstValueFrom } from 'rxjs';

import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type {
  QuadroAncoraPontoDto,
  QuadroAncoraTrechoDto,
  QuadroCategoriaDto,
  QuadroDto,
  QuadroFioDto,
  QuadroLugarDto,
  QuadroNotaDto,
  QuadroPaginaDto,
  QuadroQuandoDto,
  QuadroZonaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '@contratados-rpg/shared/enums';
import { type QuadroPosicao, QUADRO_ROTACAO_MAXIMA } from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Cartao } from '../../../../shared/ui/cartao/cartao.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import { SegmentadoItem } from '../../../../shared/ui/segmentado/segmentado-item.component';
import { Segmentado } from '../../../../shared/ui/segmentado/segmentado.component';
import { categoriasSugeridas, tituloDoLugar } from '../../quadro-apresentacao';
import { paginaDoQuadro } from '../../quadro-estado';
import type { Ponto } from '../../quadro-geometria';
import {
  type QuadroLembrado,
  gravarLegendaRecolhida,
  gravarSugestaoDispensada,
  lerLegendaRecolhida,
  lerSugestaoDispensada,
} from '../../quadro-preferencias';
import {
  blocosDoMarkdown,
  ligacaoRepetida,
  pontoDeOrigem,
  trechoDeOrigem,
} from '../../quadro-trecho';
import { QuadroPresencaStore } from '../../quadro-presenca.store';
import { QuadroStore } from '../../quadro.store';
import { QuadroCategorias } from '../quadro-categorias/quadro-categorias.component';
import {
  type NotaEditada,
  QuadroInspetor,
} from '../quadro-inspetor/quadro-inspetor.component';
import { QuadroLinhaLista } from '../quadro-linha-lista/quadro-linha-lista.component';
import { QuadroQuando } from '../quadro-quando/quadro-quando.component';
import { quandoVizinho } from '../../quadro-tempo';
import { QuadroLegenda } from '../quadro-legenda/quadro-legenda.component';
import { QuadroLinha } from '../quadro-linha/quadro-linha.component';
import {
  type DestaqueDoQuadro,
  QuadroMural,
  type SelecaoDoQuadro,
} from '../quadro-mural/quadro-mural.component';
import { QuadroPaginaEditor } from '../quadro-pagina-editor/quadro-pagina-editor.component';
import { QuadroPontoJanela } from '../quadro-ponto-janela/quadro-ponto-janela.component';
import { QuadroSumario } from '../quadro-sumario/quadro-sumario.component';

type Painel = 'categorias' | 'sumario' | 'linha';

/** Primeira ponta escolhida no modo Ligar; só ela pode ser um trecho ou um ponto. */
interface OrigemDaLigacao {
  readonly lugarId: number;
  readonly ancora: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
}

/** Para que a janela de marcar foi aberta: um ponto novo numa foto, ou o de um fio. */
type PedidoDePonto =
  | { readonly tipo: 'marcar'; readonly lugarId: number }
  | { readonly tipo: 'remarcar'; readonly fioId: number };

const NOTA_NOVA = 'Nova nota';
const PAGINA_NOVA = 'Nova página';
const ZONA_NOVA = 'Nova zona';
const LINHA_NOVA = 'Linha do tempo';
/** Onde o item novo cai em relação ao meio da tela, com um sorteio para não empilhar. */
const DESVIO = 30;

function sortear(amplitude: number): number {
  return (Math.random() * 2 - 1) * amplitude;
}

/** Leve rotação do papel preso, dentro do que o servidor aceita. */
function rotacaoNova(): number {
  return Math.round(sortear(Math.min(1.4, QUADRO_ROTACAO_MAXIMA)) * 10) / 10;
}

/**
 * A tela do quadro (`quadro-02`): barra, mural e o que flutua sobre ele (categorias, sumário,
 * inspetor, legenda, sugestão e aviso do modo Ligar). Serve aos três papéis — o que cada um pode
 * vem do quadro carregado (`editavel`) e do papel. Estado e escritas são da `QuadroStore`.
 */
@Component({
  selector: 'app-quadro-tela',
  imports: [
    Botao,
    BotaoIcone,
    Cartao,
    Chip,
    Esqueleto,
    EstadoVazio,
    Icone,
    QuadroCategorias,
    QuadroInspetor,
    QuadroLinhaLista,
    QuadroQuando,
    QuadroLegenda,
    QuadroLinha,
    QuadroMural,
    QuadroPaginaEditor,
    QuadroPontoJanela,
    QuadroSumario,
    Segmentado,
    SegmentadoItem,
    Tooltip,
  ],
  providers: [QuadroPresencaStore],
  templateUrl: './quadro-tela.component.html',
  styleUrl: './quadro-tela.component.scss',
  host: {
    '(document:keydown.escape)': 'aoPressionarEsc($event)',
    '(document:fullscreenchange)': 'aoMudarTelaCheia()',
  },
})
export class QuadroTela implements OnDestroy {
  protected readonly store = inject(QuadroStore);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly documento = inject(DOCUMENT);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);

  /** Documento pedido pela Biblioteca ("Prender no quadro"). */
  readonly prenderDocumentoId = input<number | null>(null);
  readonly documentoPreso = output<void>();
  /** "Mostrar no quadro dos jogadores" (`quadro-08`): o mestre vai até o documento, em leitura. */
  readonly mostrarDocumentoId = input<number | null>(null);
  readonly documentoMostrado = output<void>();
  /** Página pedida por "Ver no quadro", no Caderno. */
  readonly focarPaginaId = input<number | null>(null);
  readonly paginaFocada = output<void>();
  readonly membros = input<readonly CampanhaMembroResumoDto[]>([]);
  /** Grava o que o Caderno flutuante da tela tem pendente da página. */
  readonly descarregarNoCaderno = input<((paginaId: number) => Observable<boolean>) | null>(null);

  /** A resposta de um pedido pode chegar depois de a tela sair. */
  private destruida = false;
  private readonly mural = viewChild(QuadroMural);
  private readonly inspetor = viewChild(QuadroInspetor);
  private readonly editorPagina = viewChild(QuadroPaginaEditor);

  protected readonly presenca = inject(QuadroPresencaStore);
  /** Quem segura o item que se tentou arrastar. */
  protected readonly seguradoPor = signal<string | null>(null);
  private esperaDoAviso: ReturnType<typeof setTimeout> | null = null;

  /** A última ação, já com o nome de quem fez. */
  protected readonly ultimaAcao = computed(() => {
    const acao = this.store.ultimaAcao();
    return acao ? { nome: this.presenca.nome(acao.usuarioId), texto: acao.texto } : null;
  });

  protected readonly quadros = TipoQuadroEnum;
  protected readonly semNovas: ReadonlySet<number> = new Set();
  protected readonly quadro = this.store.quadro;
  protected readonly editavel = this.store.editavel;
  protected readonly leitor = this.store.leitor;

  protected readonly ehMestre = computed(
    () => this.leitor().papel === TipoCampanhaMembroPapelEnum.MESTRE,
  );

  protected readonly painel = signal<Painel | null>(null);
  protected readonly ligando = signal(false);
  /** Item solto na linha sem "Quando": o pedido aparece ali (`quadro-09`). */
  protected readonly pedindoQuando = signal<{
    readonly lugarId: number;
    readonly zonaId: number;
    readonly posicao: Ponto;
    readonly tela: Ponto;
  } | null>(null);
  protected readonly temLinha = computed(
    () => this.quadro()?.zonas.some((zona) => zona.tipo === TipoQuadroZonaEnum.LINHA_DO_TEMPO) ?? false,
  );
  protected readonly origemLigacao = signal<OrigemDaLigacao | null>(null);
  protected readonly emTelaCheia = signal(false);
  private readonly selecaoPedida = signal<SelecaoDoQuadro | null>(null);

  /** A seleção some sozinha quando o item deixa de existir (alguém tirou, ficou privado). */
  protected readonly selecao = computed<SelecaoDoQuadro | null>(() => {
    const pedida = this.selecaoPedida();
    const quadro = this.quadro();
    if (!pedida || !quadro) return null;
    const lista: readonly { readonly id: number }[] =
      pedida.tipo === 'lugar'
        ? quadro.lugares
        : pedida.tipo === 'fio'
          ? quadro.fios
          : quadro.zonas;
    return lista.some((item) => item.id === pedida.id) ? pedida : null;
  });

  private readonly pedidoDePonto = signal<PedidoDePonto | null>(null);
  /** A foto da janela de marcar; some se o item ou o fio deixarem de existir. */
  protected readonly janelaDePonto = computed(() => {
    const pedido = this.pedidoDePonto();
    const quadro = this.quadro();
    if (!pedido || !quadro || !this.editavel()) return null;
    const fio =
      pedido.tipo === 'remarcar' ? quadro.fios.find((item) => item.id === pedido.fioId) : null;
    const atual = fio ? pontoDeOrigem(fio) : null;
    if (pedido.tipo === 'remarcar' && !atual) return null;
    const lugarId = pedido.tipo === 'marcar' ? pedido.lugarId : fio?.lugarOrigemId;
    const foto = quadro.lugares.find((lugar) => lugar.id === lugarId)?.documento;
    return foto?.imagemUrl ? { imagemUrl: foto.imagemUrl, titulo: foto.titulo, atual } : null;
  });

  private readonly paginaAbertaId = signal<number | null>(null);
  /** A página aberta, como o quadro na tela a conhece agora. */
  protected readonly paginaAberta = computed<QuadroPaginaDto | null>(() => {
    const id = this.paginaAbertaId();
    const quadro = this.quadro();
    return id === null || !quadro ? null : paginaDoQuadro(quadro, id);
  });
  /** O lugar da página aberta no quadro na tela; `null` quando ela está fora dele. */
  private readonly lugarDaPaginaAberta = computed(() => {
    const id = this.paginaAbertaId();
    if (id === null) return null;
    return this.quadro()?.lugares.find((lugar) => lugar.pagina?.id === id) ?? null;
  });
  /** "Ligar este trecho" no editor: só com o quadro editável e a página presa nele. */
  protected readonly podeLigarTrecho = computed(
    () => this.editavel() && this.lugarDaPaginaAberta() !== null,
  );
  /** Trechos da página aberta de que saem fios, no quadro na tela. */
  protected readonly ancorasDaPaginaAberta = computed<readonly QuadroAncoraTrechoDto[]>(() => {
    const lugarId = this.lugarDaPaginaAberta()?.id;
    return (this.quadro()?.fios ?? []).flatMap((fio) => {
      const ancora = fio.lugarOrigemId === lugarId ? trechoDeOrigem(fio) : null;
      return ancora ? [ancora] : [];
    });
  });
  /** O editor nasce na primeira abertura e fica: a gravação ao fechar precisa dele vivo. */
  protected readonly editorMontado = signal(false);
  protected readonly focarTituloDaPagina = signal(false);

  private readonly lembrado = computed<QuadroLembrado | null>(
    () => {
      const tipo = this.quadro()?.tipo;
      return tipo
        ? {
            campanhaId: this.store.campanhaId,
            quadro: tipo,
            usuarioId: this.leitor().usuarioId,
          }
        : null;
    },
    {
      equal: (a, b) =>
        a === b ||
        (a !== null &&
          b !== null &&
          a.campanhaId === b.campanhaId &&
          a.quadro === b.quadro &&
          a.usuarioId === b.usuarioId),
    },
  );
  protected readonly lembrar = this.lembrado;

  /** O destaque da legenda vale para um quadro: trocar de quadro o desfaz. */
  private readonly destaquePedido = linkedSignal<QuadroLembrado | null, DestaqueDoQuadro>({
    source: this.lembrado,
    computation: () => null,
  });
  /** Categoria excluída (por outra pessoa, inclusive) não deixa o mural apagado sem saída. */
  protected readonly destaque = computed<DestaqueDoQuadro>(() => {
    const pedido = this.destaquePedido();
    if (typeof pedido !== 'number') return pedido;
    return this.quadro()?.categorias.some((categoria) => categoria.id === pedido)
      ? pedido
      : null;
  });

  protected readonly legendaRecolhida = linkedSignal<QuadroLembrado | null, boolean>({
    source: this.lembrado,
    computation: (alvo) => {
      const escolhida = alvo ? lerLegendaRecolhida(alvo) : null;
      // No celular a legenda nasce recolhida.
      return escolhida ?? this.telaEstreita();
    },
  });

  private readonly sugestaoDispensada = linkedSignal<QuadroLembrado | null, boolean>({
    source: this.lembrado,
    computation: (alvo) => (alvo ? lerSugestaoDispensada(alvo) : true),
  });

  protected readonly sugestoes = computed(() => {
    const quadro = this.quadro();
    if (!quadro || !this.editavel() || this.sugestaoDispensada()) return [];
    return quadro.categorias.length > 0 ? [] : categoriasSugeridas(quadro.tipo);
  });

  protected readonly vazio = computed(() => {
    const quadro = this.quadro();
    return quadro !== null && quadro.lugares.length === 0 && quadro.zonas.length === 0;
  });

  protected readonly rotuloJogadores = computed(() => {
    const quantidade = this.store.novas().size;
    if (quantidade === 0) return 'Quadro dos jogadores';
    return `Quadro dos jogadores · ${quantidade} ${quantidade === 1 ? 'nova' : 'novas'}`;
  });

  protected readonly avisoLigacao = computed(() => {
    const origem = this.origemLigacao();
    if (!origem) return 'Escolha o primeiro item da ligação.';
    if (!origem.ancora) return 'Agora escolha o item de destino.';
    return origem.ancora.tipo === QuadroAncoraTipoEnum.PONTO
      ? 'Clique no item que se liga a este ponto.'
      : 'Clique no item que se liga a este trecho.';
  });

  constructor() {
    effect(() => this.presenca.definirMembros(this.membros()));
    effect(() => {
      if (this.quadro()) untracked(() => this.presenca.iniciar());
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.esperaDoAviso) clearTimeout(this.esperaDoAviso);
    });
    // "Prender no quadro" vindo da Biblioteca: espera o quadro próprio carregar.
    effect(() => {
      const documentoId = this.prenderDocumentoId();
      const carregando = this.store.carregando();
      if (documentoId === null || carregando) return;
      untracked(() => this.prenderDocumento(documentoId));
    });
    effect(() => {
      const documentoId = this.mostrarDocumentoId();
      const carregando = this.store.carregando();
      if (documentoId === null || carregando) return;
      untracked(() => this.mostrarDocumento(documentoId));
    });
    effect(() => {
      const paginaId = this.focarPaginaId();
      const carregando = this.store.carregando();
      if (paginaId === null || carregando) return;
      untracked(() => this.focarPagina(paginaId));
    });
    // A página aberta deixou de existir para quem lê (excluída, ou privada de outro).
    effect(() => {
      const id = this.paginaAbertaId();
      const quadro = this.quadro();
      if (id === null || !quadro || this.paginaAberta()) return;
      untracked(() => {
        this.paginaAbertaId.set(null);
        this.notificacao.notificar({
          severidade: 'informacao',
          resumo: 'A página deixou de estar disponível.',
        });
      });
    });
  }

  ngOnDestroy(): void {
    this.destruida = true;
  }

  // ── Barra ──────────────────────────────────────────────────────────────

  protected trocarQuadro(tipo: TipoQuadroEnum): void {
    if (this.store.ativo() === tipo) return;
    this.gravarPendencias();
    this.selecaoPedida.set(null);
    this.sairDoModoLigar();
    this.fecharJanelaDePonto();
    // O pedido de "Quando" é do quadro em que o item foi solto.
    this.pedindoQuando.set(null);
    this.store.trocar(tipo);
  }

  protected novaNota(): void {
    const centro = this.centro();
    this.store
      .criarNota({
        titulo: NOTA_NOVA,
        posicao: { x: centro.x - 125 + sortear(DESVIO), y: centro.y - 70 + sortear(DESVIO) },
        rotacao: rotacaoNova(),
      })
      .subscribe((lugar) => this.selecionarEFocar({ tipo: 'lugar', id: lugar.id }));
  }

  protected novaPagina(): void {
    const centro = this.centro();
    this.store
      .criarPagina({
        titulo: PAGINA_NOVA,
        posicao: { x: centro.x - 170 + sortear(DESVIO), y: centro.y - 120 + sortear(DESVIO) },
      })
      .subscribe((lugar) => {
        if (this.destruida || !lugar.pagina) return;
        this.selecaoPedida.set({ tipo: 'lugar', id: lugar.id });
        this.abrirPagina(lugar.pagina.id, true);
      });
  }

  protected novaZona(): void {
    const centro = this.centro();
    this.store
      .criarZona(ZONA_NOVA, { x: centro.x - 80, y: centro.y - 140 })
      .subscribe((zona) => this.selecionarEFocar({ tipo: 'zona', id: zona.id }));
  }

  protected alternarLigar(): void {
    if (this.ligando()) {
      this.sairDoModoLigar();
    } else {
      this.selecaoPedida.set(null);
      this.ligando.set(true);
    }
  }

  protected avisarSegurado(nome: string): void {
    this.seguradoPor.set(nome);
    if (this.esperaDoAviso) clearTimeout(this.esperaDoAviso);
    this.esperaDoAviso = setTimeout(() => this.seguradoPor.set(null), 3000);
  }

  protected alternarPainel(painel: Painel): void {
    this.painel.update((atual) => (atual === painel ? null : painel));
  }

  protected verTudo(): void {
    this.mural()?.enquadrarTudo();
  }

  protected alternarTelaCheia(): void {
    const falhou = (): void => {
      this.notificacao.notificar({
        severidade: 'aviso',
        resumo: 'Tela cheia não está disponível neste navegador.',
      });
    };
    try {
      if (this.documento.fullscreenElement) {
        void this.documento.exitFullscreen().catch(falhou);
        return;
      }
      const pedido = this.elemento.nativeElement.requestFullscreen?.();
      if (pedido) void pedido.catch(falhou);
      else falhou();
    } catch {
      falhou();
    }
  }

  protected aoMudarTelaCheia(): void {
    this.emTelaCheia.set(this.documento.fullscreenElement === this.elemento.nativeElement);
  }

  // ── Mural ──────────────────────────────────────────────────────────────

  protected novaLinhaDoTempo(): void {
    const centro = this.centro();
    this.store
      .criarZona(
        LINHA_NOVA,
        { x: centro.x - 300, y: centro.y - 160 },
        TipoQuadroZonaEnum.LINHA_DO_TEMPO,
      )
      .subscribe((zona) => this.selecionarEFocar({ tipo: 'zona', id: zona.id }));
  }

  protected soltarNaLinha(solto: {
    readonly lugar: QuadroLugarDto;
    readonly zonaId: number;
    readonly posicao: Ponto;
    readonly tela: Ponto;
  }): void {
    const { lugar, zonaId, posicao, tela } = solto;
    if (lugar.quando) {
      this.store.datar(lugar.id, lugar.quando, zonaId, posicao);
      return;
    }
    this.selecaoPedida.set(null);
    this.pedindoQuando.set({ lugarId: lugar.id, zonaId, posicao, tela });
    afterNextRender(
      () =>
        this.elemento.nativeElement
          .querySelector<HTMLElement>('.quadro-tela__quando [data-foco-inicial]')
          ?.focus(),
      { injector: this.injector },
    );
  }

  protected confirmarQuando(quando: QuadroQuandoDto): void {
    const pedido = this.pedindoQuando();
    if (!pedido) return;
    this.store.datar(pedido.lugarId, quando, pedido.zonaId, pedido.posicao);
    this.pedindoQuando.set(null);
  }

  /** Cancelar devolve o item ao lugar de antes: nada foi gravado. */
  protected cancelarQuando(): void {
    this.pedindoQuando.set(null);
  }

  protected tirarDaLinha(solto: { readonly lugar: QuadroLugarDto; readonly posicao: Ponto }): void {
    this.store.datar(solto.lugar.id, solto.lugar.quando, null, solto.posicao);
  }

  protected passarNaLinha(passo: {
    readonly lugar: QuadroLugarDto;
    readonly direcao: -1 | 1;
  }): void {
    const quando = quandoVizinho(this.quadro()?.lugares ?? [], passo.lugar, passo.direcao);
    if (!quando) return;
    this.store.datar(passo.lugar.id, quando, passo.lugar.linhaZonaId);
    // O papel muda de coluna: o foco o acompanha.
    afterNextRender(() => this.mural()?.irAte(passo.lugar.id), { injector: this.injector });
  }

  protected redimensionarZona(ajuste: {
    readonly zona: QuadroZonaDto;
    readonly largura: number;
  }): void {
    this.store.redimensionarZona(ajuste.zona, ajuste.largura);
  }

  protected datar(pedido: {
    readonly lugarId: number;
    readonly quando: QuadroQuandoDto | null;
    readonly linhaZonaId: number | null;
  }): void {
    this.store.datar(pedido.lugarId, pedido.quando, pedido.linhaZonaId);
  }

  protected selecionar(selecao: SelecaoDoQuadro | null): void {
    this.selecaoPedida.set(selecao);
  }

  /** Enter ou toque duplo: a página abre; o resto leva o foco para dentro do inspetor. */
  protected abrir(selecao: SelecaoDoQuadro): void {
    const pagina =
      selecao.tipo === 'lugar'
        ? this.quadro()?.lugares.find((lugar) => lugar.id === selecao.id)?.pagina
        : null;
    if (pagina) {
      this.selecaoPedida.set(selecao);
      this.abrirPagina(pagina.id);
      return;
    }
    this.selecionarEFocar(selecao);
  }

  protected abrirPagina(paginaId: number, focarTitulo = false): void {
    this.gravarPendencias();
    this.focarTituloDaPagina.set(focarTitulo);
    this.editorMontado.set(true);
    this.paginaAbertaId.set(paginaId);
  }

  protected fecharPagina(): void {
    this.paginaAbertaId.set(null);
    this.focarTituloDaPagina.set(false);
  }

  /** Tornar privada tira a página dos outros jogadores: pede confirmação. */
  protected async alterarPrivacidadeDaPagina(dto: {
    readonly pagina: QuadroPaginaDto;
    readonly privado: boolean;
  }): Promise<void> {
    if (dto.privado) {
      const confirmado = await this.confirmacao.confirmar({
        titulo: 'Só eu vejo',
        mensagem:
          'A página sai do caderno do esquadrão e os outros jogadores deixam de vê-la. ' +
          'Você passa a ser o autor; o mestre continua lendo.',
        entidade: dto.pagina.titulo,
        rotuloConfirmar: 'Tornar privada',
      });
      if (!confirmado) return;
    } else if (!(await this.gravarPaginaPendente(dto.pagina.id))) {
      this.notificacao.notificar({
        severidade: 'aviso',
        resumo: 'A página não foi gravada e continua "Só eu vejo".',
      });
      return;
    }
    this.store.alterarPrivacidadeDaPagina(dto.pagina.id, dto.privado).subscribe();
  }

  /** O autosave pendente da página, no editor do quadro e no Caderno, antes de compartilhá-la. */
  private async gravarPaginaPendente(paginaId: number): Promise<boolean> {
    const gravacoes = await Promise.all(
      [this.editorPagina()?.descarregar(paginaId), this.descarregarNoCaderno()?.(paginaId)].map(
        (gravacao) => (gravacao ? firstValueFrom(gravacao) : true),
      ),
    );
    return gravacoes.every(Boolean);
  }

  protected aoEscolherNaLigacao(lugarId: number): void {
    const origem = this.origemLigacao();
    if (origem === null) {
      this.origemLigacao.set({ lugarId, ancora: null });
    } else if (origem.lugarId === lugarId) {
      this.origemLigacao.set(null);
    } else {
      this.sairDoModoLigar();
      this.criarFio(origem.lugarId, lugarId, origem.ancora);
    }
  }

  /** Pino de trecho: é a origem; já havendo uma, vale como a página inteira de destino. */
  protected aoEscolherTrecho(dto: { origemId: number; ancora: QuadroAncoraTrechoDto }): void {
    if (this.ligando() && this.origemLigacao()) this.aoEscolherNaLigacao(dto.origemId);
    else this.entrarNoModoLigar({ lugarId: dto.origemId, ancora: dto.ancora });
  }

  /** "Ligar este trecho", no editor, que já se fechou gravando. */
  protected ligarTrechoDaPagina(dto: {
    readonly paginaId: number;
    readonly ancora: QuadroAncoraTrechoDto;
  }): void {
    const lugar = this.quadro()?.lugares.find((item) => item.pagina?.id === dto.paginaId);
    if (!lugar || !this.editavel()) return;
    this.entrarNoModoLigar({ lugarId: lugar.id, ancora: dto.ancora });
    afterNextRender(() => this.mural()?.focar('lugar', lugar.id), { injector: this.injector });
  }

  protected criarFio(
    origemId: number,
    destinoId: number,
    ancora: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null = null,
  ): void {
    const quadro = this.quadro();
    const pagina = quadro?.lugares.find((lugar) => lugar.id === origemId)?.pagina;
    const blocos =
      ancora?.tipo === QuadroAncoraTipoEnum.TRECHO && pagina
        ? blocosDoMarkdown(pagina.conteudoMarkdown, this.sanitizer)
        : [];
    if (quadro && ligacaoRepetida(quadro.fios, { origemId, destinoId, ancora }, blocos)) {
      this.notificacao.notificar({
        severidade: 'informacao',
        resumo: 'Esses dois já estão ligados.',
      });
      return;
    }
    this.store
      .criarFio(origemId, destinoId, ancora)
      .subscribe((fio) => this.selecionarEFocar({ tipo: 'fio', id: fio.id }));
  }

  protected sairDoModoLigar(): void {
    this.ligando.set(false);
    this.origemLigacao.set(null);
  }

  protected moverLugar(movimento: { lugar: QuadroLugarDto; posicao: Ponto }): void {
    this.store.moverLugar(movimento.lugar.id, movimento.posicao);
  }

  protected moverZona(movimento: { zona: QuadroZonaDto; posicao: Ponto }): void {
    this.store.moverZona(movimento.zona, movimento.posicao);
  }

  /** Delete no mural. */
  protected remover(alvo: SelecaoDoQuadro): void {
    const quadro = this.quadro();
    if (!quadro || !this.editavel()) return;
    if (alvo.tipo === 'lugar') {
      const lugar = quadro.lugares.find((item) => item.id === alvo.id);
      if (lugar) void this.tirar(lugar);
    } else if (alvo.tipo === 'fio') {
      const fio = quadro.fios.find((item) => item.id === alvo.id);
      if (fio) void this.cortarFio(fio);
    } else {
      const zona = quadro.zonas.find((item) => item.id === alvo.id);
      if (zona) void this.excluirZona(zona);
    }
  }

  // ── Inspetor ───────────────────────────────────────────────────────────

  protected fecharInspetor(): void {
    const selecao = this.selecao();
    this.gravarPendencias();
    this.selecaoPedida.set(null);
    if (selecao) this.mural()?.focar(selecao.tipo, selecao.id);
  }

  protected alterarNota(nota: NotaEditada): void {
    this.store.alterarNota(nota).subscribe();
  }

  protected categorizar(dto: { lugarId: number; categoriaId: number | null }): void {
    this.store.categorizar(dto.lugarId, dto.categoriaId);
  }

  protected ligarDeste(lugarId: number): void {
    this.entrarNoModoLigar({ lugarId, ancora: null });
    this.mural()?.focar('lugar', lugarId);
  }

  /** Tirar do quadro nunca apaga o item; só pergunta quando há fios, que não voltam. */
  protected async tirar(lugar: QuadroLugarDto): Promise<void> {
    const fios =
      this.quadro()?.fios.filter(
        (fio) => fio.lugarOrigemId === lugar.id || fio.lugarDestinoId === lugar.id,
      ).length ?? 0;
    if (fios > 0) {
      const confirmado = await this.confirmacao.confirmar({
        titulo: 'Tirar do quadro',
        mensagem: `${fios === 1 ? 'O fio ligado a' : `Os ${fios} fios ligados a`} este item ${
          fios === 1 ? 'será cortado' : 'serão cortados'
        }. O item continua existindo.`,
        entidade: tituloDoLugar(lugar),
        rotuloConfirmar: 'Tirar do quadro',
      });
      if (!confirmado) return;
    }
    this.selecaoPedida.set(null);
    this.store.tirar(lugar);
    if (lugar.nota && lugar.nota.quadroOrigem === this.quadro()?.tipo) {
      this.notificacao.notificar({
        severidade: 'informacao',
        resumo: 'A nota saiu do quadro. Ela fica em "Fora do quadro", no Sumário.',
      });
    } else if (lugar.pagina) {
      this.notificacao.notificar({
        severidade: 'informacao',
        resumo: 'A página saiu do quadro. Ela continua no Caderno.',
      });
    }
  }

  protected levar(lugar: QuadroLugarDto): void {
    this.store
      .levarParaMeuQuadro(lugar, { x: lugar.posicaoX + 30, y: lugar.posicaoY + 30 })
      .subscribe(() => {
        this.notificacao.notificar({
          severidade: 'sucesso',
          resumo: `"${tituloDoLugar(lugar)}" está no seu quadro.`,
          detalhe: 'É o mesmo item: o que os jogadores mudarem muda lá também.',
        });
      });
  }

  protected alterarFio(dto: {
    id: number;
    rotulo: string | null;
    duvida: boolean;
    ancoraOrigem?: QuadroAncoraPontoDto;
  }): void {
    this.store.alterarFio(dto.id, dto.rotulo, dto.duvida, dto.ancoraOrigem);
  }

  // ── Ponto na foto ──────────────────────────────────────────────────────

  protected marcarPontoNaFoto(lugar: QuadroLugarDto): void {
    this.gravarPendencias();
    this.pedidoDePonto.set({ tipo: 'marcar', lugarId: lugar.id });
  }

  protected remarcarPontoDoFio(fio: QuadroFioDto): void {
    // O rótulo digitado é gravado antes: remarcar manda o fio como ele está.
    this.gravarPendencias();
    this.pedidoDePonto.set({ tipo: 'remarcar', fioId: fio.id });
  }

  /** Ponto novo entra no modo Ligar com a origem nele; remarcado, altera o fio. */
  protected aoMarcarPonto(posicao: QuadroPosicao): void {
    const pedido = this.pedidoDePonto();
    const janela = this.janelaDePonto();
    this.fecharJanelaDePonto();
    if (!pedido || !janela) return;
    const { x, y } = posicao;
    if (pedido.tipo === 'marcar') {
      this.entrarNoModoLigar({
        lugarId: pedido.lugarId,
        ancora: { tipo: QuadroAncoraTipoEnum.PONTO, x, y, rotulo: null },
      });
      afterNextRender(() => this.mural()?.focar('lugar', pedido.lugarId), {
        injector: this.injector,
      });
      return;
    }
    const fio = this.quadro()?.fios.find((item) => item.id === pedido.fioId);
    if (!fio || !janela.atual) return;
    this.store.alterarFio(fio.id, fio.rotulo, fio.duvida, { ...janela.atual, x, y });
    afterNextRender(() => this.inspetor()?.focarRemarcar(), { injector: this.injector });
  }

  protected fecharJanelaDePonto(): void {
    this.pedidoDePonto.set(null);
  }

  protected async cortarFio(fio: QuadroFioDto): Promise<void> {
    // Um fio sem rótulo se refaz num gesto; com rótulo, o texto se perde.
    if (fio.rotulo) {
      const confirmado = await this.confirmacao.confirmar({
        titulo: 'Cortar o fio',
        mensagem: 'O rótulo deste fio se perde.',
        entidade: fio.rotulo,
        rotuloConfirmar: 'Cortar o fio',
      });
      if (!confirmado) return;
    }
    this.selecaoPedida.set(null);
    this.store.cortarFio(fio.id);
  }

  protected renomearZona(dto: { zona: QuadroZonaDto; nome: string }): void {
    this.store.renomearZona(dto.zona, dto.nome);
  }

  protected async excluirZona(zona: QuadroZonaDto): Promise<void> {
    const confirmado = await this.confirmacao.confirmar({
      titulo: 'Excluir zona',
      mensagem: 'A etiqueta sai do quadro. Os itens ficam onde estão.',
      entidade: zona.nome,
      rotuloConfirmar: 'Excluir zona',
    });
    if (!confirmado) return;
    this.selecaoPedida.set(null);
    this.store.excluirZona(zona.id);
  }

  // ── Categorias, sumário, legenda e sugestão ────────────────────────────

  protected criarCategoria(dto: { nome: string; cor: TipoQuadroCategoriaCorEnum }): void {
    this.store.criarCategoria(dto.nome, dto.cor).subscribe();
  }

  protected alterarCategoria(dto: {
    id: number;
    nome: string;
    cor: TipoQuadroCategoriaCorEnum;
  }): void {
    this.store.alterarCategoria(dto.id, dto.nome, dto.cor);
  }

  protected async excluirCategoria(categoria: QuadroCategoriaDto): Promise<void> {
    const confirmado = await this.confirmacao.confirmar({
      titulo: 'Excluir categoria',
      mensagem: 'Os itens dela ficam sem categoria.',
      entidade: categoria.nome,
      rotuloConfirmar: 'Excluir categoria',
    });
    if (!confirmado) return;
    this.store.excluirCategoria(categoria.id);
  }

  protected irAte(lugarId: number): void {
    // No celular o sumário é uma folha sobre o mural: fecha para o item aparecer.
    if (this.telaEstreita()) this.painel.set(null);
    this.marcar(lugarId);
    this.mural()?.irAte(lugarId);
  }

  protected prenderDeNovo(nota: QuadroNotaDto): void {
    const centro = this.centro();
    this.store
      .prender({
        tipoItem: TipoQuadroItemEnum.NOTA,
        itemId: nota.id,
        posicao: { x: centro.x - 125 + sortear(DESVIO), y: centro.y - 70 + sortear(DESVIO) },
        rotacao: rotacaoNova(),
      })
      .subscribe((lugar) => this.selecaoPedida.set({ tipo: 'lugar', id: lugar.id }));
  }

  protected prenderPaginaDeNovo(pagina: QuadroPaginaDto): void {
    const centro = this.centro();
    this.store
      .prender({
        tipoItem: TipoQuadroItemEnum.PAGINA,
        itemId: pagina.id,
        posicao: { x: centro.x - 170 + sortear(DESVIO), y: centro.y - 120 + sortear(DESVIO) },
        rotacao: 0,
      })
      .subscribe((lugar) => this.selecaoPedida.set({ tipo: 'lugar', id: lugar.id }));
  }

  protected destacar(destaque: DestaqueDoQuadro): void {
    this.destaquePedido.set(destaque);
  }

  protected recolherLegenda(recolhida: boolean): void {
    this.legendaRecolhida.set(recolhida);
    const alvo = this.lembrado();
    if (alvo) gravarLegendaRecolhida(alvo, recolhida);
  }

  protected criarSugeridas(): void {
    const sugestoes = this.sugestoes();
    this.dispensarSugestao();
    // Uma de cada vez, para as categorias nascerem na ordem sugerida.
    const criar = (indice: number): void => {
      const sugestao = sugestoes[indice];
      if (!sugestao) return;
      this.store
        .criarCategoria(sugestao.nome, sugestao.cor)
        .subscribe(() => criar(indice + 1));
    };
    criar(0);
  }

  protected dispensarSugestao(): void {
    const alvo = this.lembrado();
    if (alvo) gravarSugestaoDispensada(alvo);
    this.sugestaoDispensada.set(true);
  }

  // ── Teclado ────────────────────────────────────────────────────────────

  /** Esc sai do modo, depois da seleção, depois do painel. */
  protected aoPressionarEsc(evento: Event): void {
    const alvo = evento.target as Element | null;
    // Um diálogo, menu ou lista aberta trata o próprio Esc.
    if (evento.defaultPrevented || alvo?.closest?.('dialog, [role="listbox"], [role="menu"]')) {
      return;
    }
    if (this.ligando()) {
      this.sairDoModoLigar();
    } else if (this.selecao()) {
      this.fecharInspetor();
    } else if (this.painel()) {
      this.painel.set(null);
    }
  }

  // ── Interno ────────────────────────────────────────────────────────────

  private entrarNoModoLigar(origem: OrigemDaLigacao): void {
    this.gravarPendencias();
    this.selecaoPedida.set(null);
    this.ligando.set(true);
    this.origemLigacao.set(origem);
  }

  private gravarPendencias(): void {
    this.inspetor()?.gravarPendente(true);
  }

  private centro(): Ponto {
    return this.mural()?.centroVisivel() ?? { x: 0, y: 0 };
  }

  private selecionarEFocar(selecao: SelecaoDoQuadro): void {
    if (this.destruida) return;
    this.selecaoPedida.set(selecao);
    afterNextRender(() => this.inspetor()?.focarPrimeiroCampo(), { injector: this.injector });
  }

  private prenderDocumento(documentoId: number): void {
    this.documentoPreso.emit();
    const proprio = this.ehMestre() ? TipoQuadroEnum.MESTRE : TipoQuadroEnum.JOGADOR;
    this.trocarQuadro(proprio);
    const quadro: QuadroDto | null = this.quadro();
    if (!quadro?.editavel) return;
    const preso = quadro.lugares.find((lugar) => lugar.documento?.id === documentoId);
    if (preso) {
      this.notificacao.notificar({
        severidade: 'informacao',
        resumo: 'Isso já está no quadro.',
      });
      this.mostrarQuandoPintado(preso.id);
      return;
    }
    // O mural pode ainda não ter sido desenhado: o centro só existe depois.
    afterNextRender(
      () => {
        const centro = this.centro();
        this.store
          .prender({
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: documentoId,
            posicao: { x: centro.x - 135 + sortear(DESVIO), y: centro.y - 70 + sortear(DESVIO) },
            rotacao: rotacaoNova(),
          })
          .subscribe((lugar) => {
            // O painel da Biblioteca pode estar por cima do meio da tela: o aviso confirma.
            this.notificacao.notificar({
              severidade: 'sucesso',
              resumo: `"${tituloDoLugar(lugar)}" foi preso no quadro.`,
            });
            this.mostrarQuandoPintado(lugar.id);
          });
      },
      { injector: this.injector },
    );
  }

  private mostrarDocumento(documentoId: number): void {
    this.documentoMostrado.emit();
    const lugar = this.store
      .quadroCarregado(TipoQuadroEnum.JOGADOR)
      ?.lugares.find((item) => item.documento?.id === documentoId);
    if (!lugar) {
      this.notificacao.notificar({
        severidade: 'informacao',
        resumo: 'Esse documento não está no quadro dos jogadores.',
      });
      return;
    }
    this.trocarQuadro(TipoQuadroEnum.JOGADOR);
    // Depois da vista que o mural restaura ao desenhar este quadro.
    afterNextRender(() => setTimeout(() => this.mostrarQuandoPintado(lugar.id)), {
      injector: this.injector,
    });
  }

  /**
   * "Ver no quadro": o quadro dos jogadores tem prioridade (a página de jogador e a do esquadrão se
   * leem lá); a privada do mestre está no dele.
   */
  private focarPagina(paginaId: number): void {
    this.paginaFocada.emit();
    const carregados = [TipoQuadroEnum.JOGADOR, TipoQuadroEnum.MESTRE].flatMap((tipo) => {
      const quadro = this.store.quadroCarregado(tipo);
      return quadro ? [quadro] : [];
    });
    for (const quadro of carregados) {
      const lugar = quadro.lugares.find((item) => item.pagina?.id === paginaId);
      if (!lugar) continue;
      this.trocarQuadro(quadro.tipo);
      // Depois da vista que o mural restaura ao desenhar este quadro.
      afterNextRender(() => setTimeout(() => this.mostrarQuandoPintado(lugar.id)), {
        injector: this.injector,
      });
      return;
    }
    const solta = carregados.find((quadro) =>
      quadro.paginasSoltas.some((pagina) => pagina.id === paginaId),
    );
    if (solta) {
      this.trocarQuadro(solta.tipo);
      this.painel.set('sumario');
    }
    this.notificacao.notificar({
      severidade: 'informacao',
      resumo: solta
        ? 'Essa página está fora do quadro. Ela aparece no Sumário.'
        : 'Essa página não está no quadro.',
    });
  }

  private mostrarQuandoPintado(lugarId: number): void {
    if (this.destruida) return;
    this.marcar(lugarId);
    afterNextRender(() => this.mural()?.irAte(lugarId), { injector: this.injector });
  }

  /**
   * Marca o item a que se foi. No celular o inspetor é uma folha que o cobriria: ali só o foco,
   * posto pelo mural, o marca.
   */
  private marcar(lugarId: number): void {
    this.selecaoPedida.set(this.telaEstreita() ? null : { tipo: 'lugar', id: lugarId });
  }

  private telaEstreita(): boolean {
    return Boolean(globalThis.matchMedia?.('(max-width: 560px)').matches);
  }
}
