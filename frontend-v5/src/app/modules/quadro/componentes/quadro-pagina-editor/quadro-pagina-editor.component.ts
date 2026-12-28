import {
  Component,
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
import type { Observable } from 'rxjs';

import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type { QuadroAncoraTrechoDto, QuadroPaginaDto } from '@contratados-rpg/shared/dtos/quadro';
import { QuadroAncoraTipoEnum } from '@contratados-rpg/shared/enums';
import { PAGINA_CADERNO_TITULO_MAXIMO, resolverTrecho } from '@contratados-rpg/shared/validators';

import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import {
  type EditorMarkdownSelecao,
  type EditorMarkdownTrecho,
  EditorMarkdown,
} from '../../../../shared/ui/editor-markdown/editor-markdown.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { Modal } from '../../../../shared/ui/modal/modal.component';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import { CadernoEsquadraoColaborativoService } from '../../../pagina-caderno/caderno-esquadrao-colaborativo.service';
import { CadernoFlutuanteStore } from '../../../pagina-caderno/caderno-flutuante.store';
import { CadernoParticipantes } from '../../../pagina-caderno/caderno-participantes.component';
import { CadernoSalvamento } from '../../../pagina-caderno/caderno-salvamento.component';
import {
  CadernoVinculoBiblioteca,
  PREFIXO_DOCUMENTO_CADERNO,
  lerDocumentoDoVinculo,
} from '../../../pagina-caderno/caderno-vinculo-biblioteca.component';
import {
  type LeitorDoQuadro,
  type ModoDaPagina,
  ehMestre,
  modoDaPagina,
  seloPrivadoDaPagina,
} from '../../quadro-apresentacao';
import { blocosDoMarkdown, contarTrechosLigados } from '../../quadro-trecho';

interface Sessao {
  readonly id: number;
  readonly modo: ModoDaPagina;
}

/**
 * A página aberta sobre o quadro (`quadro-03`). Quem pode escrever recebe o editor do Caderno, com a
 * mesma gravação de lá: a privada pelo `CadernoFlutuanteStore` (autosave, versão e conflito), a do
 * esquadrão pelo `CadernoEsquadraoColaborativoService` (Yjs e presença). Quem não pode (mestre em
 * página de jogador, espectador) lê o texto que o quadro já traz, **sem rota do Caderno**.
 *
 * Fica montado depois da primeira abertura, para a gravação disparada ao fechar não ser cancelada.
 */
@Component({
  selector: 'app-quadro-pagina-editor',
  imports: [
    Botao,
    CadernoParticipantes,
    CadernoSalvamento,
    CadernoVinculoBiblioteca,
    Campo,
    Chip,
    EditorMarkdown,
    Esqueleto,
    EstadoVazio,
    Modal,
  ],
  providers: [CadernoFlutuanteStore, CadernoEsquadraoColaborativoService],
  templateUrl: './quadro-pagina-editor.component.html',
  styleUrl: './quadro-pagina-editor.component.scss',
})
export class QuadroPaginaEditor implements OnDestroy {
  /** `null` fecha. */
  readonly pagina = input<QuadroPaginaDto | null>(null);
  readonly campanhaId = input.required<number>();
  readonly leitor = input.required<LeitorDoQuadro>();
  /** Para a cor de quem aparece na presença. */
  readonly membros = input<readonly CampanhaMembroResumoDto[]>([]);
  /** Página recém-criada: o foco vai ao título, já selecionado. */
  readonly focarTitulo = input(false);

  /** Quadro editável com a página presa nele: oferece "Ligar este trecho" e conta os ligados. */
  readonly ligavel = input(false);
  /** Trechos desta página de que saem fios, no quadro aberto. */
  readonly ancoras = input<readonly QuadroAncoraTrechoDto[]>([]);

  readonly fechou = output<void>();
  /** Sai depois de `fechou`, só quando a página se fechou sem descartar nada. */
  readonly ligarTrecho = output<{
    readonly paginaId: number;
    readonly ancora: QuadroAncoraTrechoDto;
  }>();

  protected readonly store = inject(CadernoFlutuanteStore);
  protected readonly colaboracao = inject(CadernoEsquadraoColaborativoService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly notificacao = inject(NotificacaoService);
  private readonly editor = viewChild(EditorMarkdown);

  protected readonly tituloMaximo = PAGINA_CADERNO_TITULO_MAXIMO;
  protected readonly prefixoDocumento = PREFIXO_DOCUMENTO_CADERNO;
  /** Falso só enquanto se pergunta sobre o que não foi gravado. */
  protected readonly modalAberto = signal(true);
  protected readonly selecaoBiblioteca = signal<EditorMarkdownSelecao | null>(null);
  protected readonly documentoBibliotecaId = signal<number | null>(null);

  protected readonly modo = computed<ModoDaPagina | null>(() => {
    const pagina = this.pagina();
    return pagina ? modoDaPagina(this.leitor(), pagina) : null;
  });
  protected readonly ehMestre = computed(() => ehMestre(this.leitor()));
  protected readonly selo = computed(() => {
    const pagina = this.pagina();
    return pagina ? seloPrivadoDaPagina(this.leitor(), pagina) : null;
  });
  protected readonly cabecalho = computed(() => {
    const autor = this.pagina()?.autorNome;
    return autor ? `Página · ${autor}` : 'Página';
  });
  /** A privada já foi lida para o store. */
  protected readonly privadaPronta = computed(
    () => this.store.paginaAtiva()?.id === this.pagina()?.id && !this.store.estado().carregando,
  );

  /** O texto da página do esquadrão como o editor o tem agora. */
  private readonly textoDoEsquadrao = linkedSignal(() => this.pagina()?.conteudoMarkdown ?? '');

  /** "N trechos ligados"; vazio quando nenhum. */
  protected readonly contagemDeTrechos = computed(() => {
    const ancoras = this.ancoras();
    if (!this.ligavel() || ancoras.length === 0) return '';
    const markdown =
      this.modo() === 'PRIVADA'
        ? this.store.rascunho().conteudoMarkdown
        : this.textoDoEsquadrao();
    const total = contarTrechosLigados(ancoras, blocosDoMarkdown(markdown, this.sanitizer));
    if (total === 0) return '';
    return total === 1 ? '1 trecho ligado' : `${total} trechos ligados`;
  });

  private sessao: Sessao | null = null;
  private tituloFocado = false;

  constructor() {
    effect(() => {
      const id = this.pagina()?.id ?? null;
      const modo = this.modo();
      const salvamento = this.store.estadoSalvamento();
      untracked(() => this.sincronizarSessao(id, modo, salvamento === 'SALVANDO'));
    });
    effect(() => {
      const membros = this.membros();
      untracked(() => this.colaboracao.definirMembros(membros));
    });
    effect(() => {
      const pronta =
        this.focarTitulo() &&
        (this.modo() === 'PRIVADA'
          ? this.privadaPronta()
          : this.modo() === 'ESQUADRAO' && this.colaboracao.documento() !== null);
      if (!pronta || this.tituloFocado) return;
      this.tituloFocado = true;
      untracked(() => this.focarOTitulo());
    });
  }

  ngOnDestroy(): void {
    this.colaboracao.concluir();
    this.store.descartarCampanha();
  }

  /** Grava o pendente da página privada e espera — antes de compartilhá-la. */
  descarregar(paginaId: number): Observable<boolean> {
    return this.store.descarregar(paginaId);
  }

  protected digitarTituloPrivado(evento: Event): void {
    this.store.alterarRascunho({
      titulo: (evento.target as HTMLInputElement).value,
      conteudoMarkdown: this.store.rascunho().conteudoMarkdown,
    });
  }

  protected escreverPrivada(conteudoMarkdown: string): void {
    this.store.alterarRascunho({ titulo: this.store.rascunho().titulo, conteudoMarkdown });
  }

  protected escreverDoEsquadrao(conteudoMarkdown: string): void {
    this.textoDoEsquadrao.set(conteudoMarkdown);
    this.colaboracao.definirConteudoMarkdown(conteudoMarkdown);
  }

  /**
   * Fecha pelo fluxo normal e pede a ligação. O índice e a citação são os do Markdown gravado, que
   * é o que o mural lê.
   */
  protected async aoLigarTrecho(trecho: EditorMarkdownTrecho): Promise<void> {
    const paginaId = this.pagina()?.id;
    if (paginaId === undefined || !this.ligavel()) return;
    const markdown = await this.aoFechar();
    if (markdown === null) return;
    const blocos = blocosDoMarkdown(markdown, this.sanitizer);
    const indice = resolverTrecho({ citacao: trecho.texto, indiceBloco: trecho.indice }, blocos);
    if (indice === null) {
      this.notificacao.notificar({
        severidade: 'aviso',
        resumo: 'Não foi possível ligar este trecho.',
      });
      return;
    }
    const ancora: QuadroAncoraTrechoDto = {
      tipo: QuadroAncoraTipoEnum.TRECHO,
      citacao: blocos[indice],
      indiceBloco: indice,
    };
    this.ligarTrecho.emit({ paginaId, ancora });
  }

  protected digitarTituloDoEsquadrao(evento: Event): void {
    this.colaboracao.definirTitulo((evento.target as HTMLInputElement).value);
  }

  protected tentarDeNovo(): void {
    const sessao = this.sessao;
    if (!sessao) return;
    if (sessao.modo === 'ESQUADRAO') this.colaboracao.abrir(sessao.id);
    else this.store.recuperarPagina(sessao.id);
  }

  protected vincularBiblioteca(selecao: EditorMarkdownSelecao): void {
    this.fecharBiblioteca();
    this.selecaoBiblioteca.set(selecao);
  }

  protected abrirVinculoBiblioteca(href: string): void {
    const documentoId = lerDocumentoDoVinculo(href);
    if (documentoId === null) return;
    this.fecharBiblioteca();
    this.documentoBibliotecaId.set(documentoId);
  }

  protected fecharBiblioteca(): void {
    this.selecaoBiblioteca()?.cancelar();
    this.selecaoBiblioteca.set(null);
    this.documentoBibliotecaId.set(null);
  }

  /**
   * O diálogo fechou. A privada grava o pendente; o que não pode ser gravado (conflito, falha, sem
   * título) pede confirmação antes de se perder — "Cancelar" reabre com o rascunho. Devolve o
   * Markdown do editor quando fechou sem descartar; `null` nos outros casos.
   */
  protected async aoFechar(): Promise<string | null> {
    // O Escape pode chegar duas vezes: pelo conteúdo e pelo `cancel` do diálogo.
    if (!this.modalAberto()) return null;
    this.modalAberto.set(false);
    let markdown = this.editor()?.confirmarValor() ?? null;
    if (this.sessao?.modo === 'PRIVADA' && this.privadaPronta()) {
      this.store.salvarAgora();
      const salvamento = this.store.estadoSalvamento();
      const semTitulo = !this.store.rascunho().titulo.trim() && this.store.temAlteracoesNaoSalvas();
      if (salvamento === 'CONFLITO' || salvamento === 'FALHA' || semTitulo) {
        const descartar = await this.confirmacao.confirmar({
          titulo: 'Fechar sem gravar',
          mensagem: semTitulo
            ? 'Sem título a página não é gravada. As últimas alterações se perdem.'
            : 'As últimas alterações não foram gravadas e se perdem.',
          rotuloConfirmar: 'Fechar sem gravar',
          rotuloCancelar: 'Continuar escrevendo',
        });
        if (!descartar) {
          this.modalAberto.set(true);
          return null;
        }
        // Descartado: o rascunho não pode continuar valendo como pendência.
        this.store.desselecionarPagina();
        markdown = null;
      }
    }
    this.fechou.emit();
    return markdown;
  }

  private sincronizarSessao(id: number | null, modo: ModoDaPagina | null, gravando: boolean): void {
    const atual = this.sessao;
    if ((atual?.id ?? null) === id && (atual?.modo ?? null) === modo) return;
    // Uma gravação em voo aplicaria a página antiga sobre a que se abre: espera por ela.
    if (modo === 'PRIVADA' && gravando) return;
    this.encerrarSessao();
    if (id === null || modo === null) return;
    this.sessao = { id, modo };
    this.modalAberto.set(true);
    if (modo === 'PRIVADA') {
      this.store.abrir(this.campanhaId());
      this.store.recuperarPagina(id);
    } else if (modo === 'ESQUADRAO') {
      this.colaboracao.definirMembros(this.membros());
      this.colaboracao.abrir(id);
    }
  }

  private encerrarSessao(): void {
    const anterior = this.sessao;
    this.sessao = null;
    this.tituloFocado = false;
    this.fecharBiblioteca();
    if (anterior?.modo === 'PRIVADA') this.store.salvarAgora();
    else if (anterior?.modo === 'ESQUADRAO') this.colaboracao.concluir();
  }

  private focarOTitulo(): void {
    // Depois do `showModal()`, que leva o foco ao diálogo.
    afterNextRender(
      () =>
        setTimeout(() => {
          const campo =
            this.elemento.nativeElement.querySelector<HTMLInputElement>('[data-foco-inicial]');
          campo?.focus();
          campo?.select();
        }),
      { injector: this.injector },
    );
  }
}
