import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';

import type {
  DocumentoRecuperadoDto,
  DocumentoResumoDto,
} from '@contratados-rpg/shared/dtos/documento';

import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { BibliotecaOrganizacaoStore } from '../../biblioteca-organizacao.store';
import {
  NENHUM_LEITOR,
  leitoresDoDocumento,
  type DocumentoLeitoresPorDocumento,
} from '../../documento-leitores';
import { iconeTipoDocumento } from '../../documento-tipo';
import { linhasVisiveis, montarArvore } from '../../documento-arvore';
import { gravarUltimoLido, lerUltimoLido } from '../../documento-ultimo-lido';
import { BuscaDocumentos } from '../busca-documentos/busca-documentos.component';
import { DocumentoAcoes } from '../documento-acoes/documento-acoes.component';
import { LeitorDocumento } from '../leitor-documento/leitor-documento.component';
import {
  ListaDocumentos,
  type DocumentoMovimento,
} from '../lista-documentos/lista-documentos.component';

/**
 * Corpo da Biblioteca (m9-11) — lista (com a busca no topo) | documento aberto, extraído do
 * `BibliotecaLayout` para a página e o painel flutuante (`BibliotecaFlutuante`) montarem o mesmo
 * miolo. O host **é** o `.biblioteca__corpo` (nenhum nó novo entre a casca e a lista), então a
 * página continua com o mesmo DOM de antes da extração.
 *
 * Uma vista por vez (a lista, ou o documento com o "voltar"): no celular pela media query, como
 * sempre; no painel (`emPainel`), também pela largura da própria janela (`@container`), que pode
 * estreitar sem o viewport mudar.
 *
 * Só apresenta — o estado é de quem monta. O que muda por papel entra por input e por projeção:
 * - as ações do documento aberto são a `DocumentoAcoes` (ui-47), desenhada aqui e igual na página e
 *   no painel; `gerir` liga as do mestre, e os eventos sobem para quem monta;
 * - `[bibliotecaCorpoDocumento]`: o corpo do documento aberto — sem projeção, o `LeitorDocumento`.
 * - `[bibliotecaAcaoLista]`: uma ação no fim do divisor da lista — o "Novo documento" do mestre, no
 *   mesmo lugar na página e no painel (ui-47).
 *
 * **Abrir ao entrar (ui-47):** com a lista carregada e nada aberto, o corpo pede (`abrir`) o último
 * documento lido nesta campanha (`documento-ultimo-lido`), ou o primeiro da lista. Só quando lista e
 * documento aparecem lado a lado — na vista única (celular, painel estreito) a entrada continua na
 * lista. Uma vez por montagem: fechar o documento depois não o reabre.
 *
 * **Pastas (biblioteca-pastas):** o corpo provê a `BibliotecaOrganizacaoStore` — a organização em
 * pastas do cargo do usuário —, compartilhada pela lista em árvore e pela busca. Mestre, jogador,
 * espectador e painel flutuante ganham as pastas por aqui, sem mudar nenhuma das três visões.
 */
/** `$bp-mobile` (`_breakpoints.scss`): abaixo dele, uma vista por vez na página. */
const LARGURA_MOBILE = 560;
/** `$painel-vista-unica` (`biblioteca-corpo.component.scss`): abaixo dele, uma vista por vez no painel. */
const LARGURA_PAINEL_LADO_A_LADO = 800;

@Component({
  selector: 'app-biblioteca-corpo',
  imports: [
    Icone,
    Botao,
    Chip,
    Esqueleto,
    EstadoVazio,
    BuscaDocumentos,
    DocumentoAcoes,
    LeitorDocumento,
    ListaDocumentos,
  ],
  templateUrl: './biblioteca-corpo.component.html',
  styleUrl: './biblioteca-corpo.component.scss',
  providers: [BibliotecaOrganizacaoStore],
  host: {
    class: 'biblioteca__corpo',
    '[class.biblioteca__corpo--documento]': 'abertoId() !== null',
    '[class.biblioteca__corpo--painel]': 'emPainel()',
  },
})
export class BibliotecaCorpo {
  private readonly organizacao = inject(BibliotecaOrganizacaoStore);

  readonly campanhaId = input.required<number>();

  readonly documentos = input.required<readonly DocumentoResumoDto[]>();
  readonly carregandoLista = input(false);
  /** O documento escolhido — decide a vista única antes mesmo de ele carregar. */
  readonly abertoId = input<number | null>(null);
  /** O documento aberto já carregado; `null` com `abertoId` é o esqueleto do painel. */
  readonly documento = input<DocumentoRecuperadoDto | null>(null);

  /** Chip Revelado/Oculto na lista, na busca e no documento aberto — só o mestre. */
  readonly mostrarEstado = input(false);
  /**
   * Quem está lendo cada documento (m9-10) — chip "N lendo" na lista e na busca, "Lendo agora" no
   * documento aberto. Só a página do mestre passa; a mesa fica com o mapa vazio e nada aparece.
   */
  readonly leitoresPorDocumento = input<DocumentoLeitoresPorDocumento>(NENHUM_LEITOR);
  /** Ordem manual da raiz (modo Organizar e ⋯ do aberto) — só o mestre. */
  readonly ordenavel = input(false);
  readonly bloqueado = input(false);
  /** Ações do mestre no documento aberto: Revelar/Ocultar, Editar e Remover (ui-47). */
  readonly gerir = input(false);
  /** Um `IMAGEM` sem arquivo não pode ser revelado. */
  readonly podeRevelar = input(true);
  /** Edição aberta: as ações do documento saem (o rodapé da edição traz Cancelar/Salvar). */
  readonly editando = input(false);
  /** Dentro do painel flutuante: cada coluna rola por dentro e a vista única segue a janela. */
  readonly emPainel = input(false);

  readonly vazioTitulo = input.required<string>();
  readonly vazioApoio = input.required<string>();
  readonly painelVazioApoio = input.required<string>();

  readonly selecionar = output<number>();
  /** Navegação pela busca: abre sem alternar o documento já aberto. */
  readonly abrir = output<number>();
  readonly mover = output<DocumentoMovimento>();
  /** "Voltar" da vista única: quem monta fecha o documento (o mestre confirma o rascunho). */
  readonly fecharDocumento = output<void>();
  readonly alternarRevelacao = output<void>();
  readonly editar = output<void>();
  readonly remover = output<void>();

  protected readonly buscaAtiva = signal(false);
  protected readonly totalBusca = signal<number | null>(null);

  protected readonly iconeTipo = iconeTipoDocumento;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** O abrir ao entrar já foi decidido nesta montagem. */
  private entrouDecidido = false;

  constructor() {
    effect(() => {
      const campanhaId = this.campanhaId();
      untracked(() => this.organizacao.iniciar(campanhaId));
    });

    // Lembra o último documento aberto, na página ou no painel.
    effect(() => {
      const abertoId = this.abertoId();
      if (abertoId !== null) {
        gravarUltimoLido(untracked(this.campanhaId), abertoId);
      }
    });

    effect(() => this.abrirAoEntrar());
  }

  /** Abrir ao entrar (ui-47): decide uma vez, quando a lista e as pastas chegaram. */
  private abrirAoEntrar(): void {
    if (this.entrouDecidido || this.carregandoLista() || this.organizacao.carregando()) {
      return;
    }
    const documentos = this.documentos();
    const organizacao = this.organizacao.organizacao();
    const jaAberto = this.abertoId() !== null;
    this.entrouDecidido = true;
    if (jaAberto || documentos.length === 0 || !this.ladoALado()) {
      return;
    }
    const lembrado = lerUltimoLido(untracked(this.campanhaId));
    const alvo =
      documentos.find((documento) => documento.id === lembrado)?.id ??
      this.primeiroDaLista(montarArvore(organizacao, documentos));
    if (alvo !== null) {
      untracked(() => this.abrir.emit(alvo));
    }
  }

  /** O primeiro documento na ordem de desenho, com todas as pastas abertas. */
  private primeiroDaLista(arvore: ReturnType<typeof montarArvore>): number | null {
    const linha = linhasVisiveis(arvore, new Set(arvore.porId.keys())).find(
      (item) => item.tipo === 'documento',
    );
    return linha?.tipo === 'documento' ? linha.documento.id : null;
  }

  /** Lista e documento lado a lado? No painel pela largura dele; na página, pelo viewport. */
  private ladoALado(): boolean {
    if (this.emPainel()) {
      return this.host.nativeElement.getBoundingClientRect().width >= LARGURA_PAINEL_LADO_A_LADO;
    }
    return typeof window.matchMedia === 'function'
      ? !window.matchMedia(`(max-width: ${LARGURA_MOBILE}px)`).matches
      : window.innerWidth > LARGURA_MOBILE;
  }

  protected readonly leitoresAberto = computed(() =>
    leitoresDoDocumento(this.leitoresPorDocumento(), this.abertoId()),
  );

  /** A busca só some com a biblioteca carregada e vazia — buscar no nada não ajuda ninguém. */
  protected readonly mostrarBusca = computed(
    () => this.buscaAtiva() || this.carregandoLista() || this.documentos().length > 0,
  );
  protected readonly contagem = computed(() => {
    if (this.buscaAtiva()) {
      return this.totalBusca();
    }
    return this.carregandoLista() ? null : this.documentos().length;
  });
  /** Sem nenhum documento, o estado vazio da lista basta: o painel nem aparece. */
  protected readonly mostrarPainel = computed(
    () =>
      this.abertoId() !== null || (!this.carregandoLista() && this.documentos().length > 0),
  );
}
