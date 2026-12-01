import {
  Component,
  ElementRef,
  type OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';

import type {
  QuadroAncoraPontoDto,
  QuadroDto,
  QuadroFioDto,
  QuadroLugarDto,
  QuadroNotaDto,
  QuadroPaginaDto,
  QuadroQuandoDto,
  QuadroZonaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroZonaEnum } from '@contratados-rpg/shared/enums';
import {
  QUADRO_ANCORA_ROTULO_MAXIMO,
  QUADRO_FIO_ROTULO_MAXIMO,
  QUADRO_NOTA_CONTEUDO_MAXIMO,
  QUADRO_NOTA_TITULO_MAXIMO,
  QUADRO_ZONA_NOME_MAXIMO,
  resolverTrecho,
} from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { Cartao } from '../../../../shared/ui/cartao/cartao.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { SegmentadoItem } from '../../../../shared/ui/segmentado/segmentado-item.component';
import { Segmentado } from '../../../../shared/ui/segmentado/segmentado.component';
import { Seletor, type SeletorOpcao } from '../../../../shared/ui/seletor/seletor.component';
import { idDoItem } from '../../quadro-estado';
import {
  type LeitorDoQuadro,
  ROTULO_FORMA,
  autorDoLugar,
  ehMestre,
  formaDoLugar,
  modoDaPagina,
  podeAlterarPrivacidadeDaPagina,
  podeEditarNota,
  podeMarcarPrivada,
  tituloDoLugar,
} from '../../quadro-apresentacao';
import { blocosDoMarkdown, pontoDeOrigem, trechoDeOrigem } from '../../quadro-trecho';
import { QuadroQuando } from '../quadro-quando/quadro-quando.component';
import { QuadroPapel } from '../quadro-papel/quadro-papel.component';
import type { SelecaoDoQuadro } from '../quadro-mural/quadro-mural.component';

export interface NotaEditada {
  readonly id: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly privado: boolean;
}

/** Digitar grava uma vez, depois de sossegar. */
const ESPERA_DIGITACAO_MS = 600;

type Rascunho =
  | { readonly tipo: 'nota'; readonly valor: NotaEditada }
  | { readonly tipo: 'fio'; readonly id: number; readonly rotulo: string }
  | { readonly tipo: 'ponto'; readonly id: number; readonly rotulo: string }
  | { readonly tipo: 'zona'; readonly id: number; readonly nome: string };

/**
 * Inspetor do que está selecionado (`quadro-02`): a nota (título, texto, categoria, "Só eu vejo"),
 * o documento ou a foto (marcar ponto), o fio (rótulo, "em dúvida", ponto na foto, cortar) e a zona (nome, excluir). Em só
 * leitura mostra o conteúdo e, para o mestre no quadro dos jogadores, "Levar para o meu quadro".
 *
 * O que se digita fica em rascunho e é emitido depois de uma pausa, ao trocar de seleção e ao
 * fechar — o eco do tempo real não sobrescreve um campo com digitação pendente.
 */
@Component({
  selector: 'app-quadro-inspetor',
  imports: [
    ReactiveFormsModule,
    Botao,
    BotaoIcone,
    Campo,
    Cartao,
    Chip,
    Icone,
    QuadroPapel,
    QuadroQuando,
    Segmentado,
    SegmentadoItem,
    Seletor,
    Tooltip,
  ],
  templateUrl: './quadro-inspetor.component.html',
  styleUrl: './quadro-inspetor.component.scss',
})
export class QuadroInspetor implements OnDestroy {
  readonly quadro = input.required<QuadroDto>();
  readonly selecao = input.required<SelecaoDoQuadro>();
  readonly leitor = input.required<LeitorDoQuadro>();
  readonly editavel = input(false);

  readonly fechar = output<void>();
  readonly alterarNota = output<NotaEditada>();
  readonly categorizar = output<{
    readonly lugarId: number;
    readonly categoriaId: number | null;
  }>();
  readonly ligarDeste = output<number>();
  readonly tirar = output<QuadroLugarDto>();
  readonly levar = output<QuadroLugarDto>();
  readonly alterarFio = output<{
    readonly id: number;
    readonly rotulo: string | null;
    readonly duvida: boolean;
    /** Só quando o ponto muda; ausente, o atual fica. */
    readonly ancoraOrigem?: QuadroAncoraPontoDto;
  }>();
  /** "Marcar ponto" na foto e "Remarcar ponto" no fio: a janela é da tela. */
  readonly marcarPonto = output<QuadroLugarDto>();
  readonly remarcarPonto = output<QuadroFioDto>();
  readonly cortarFio = output<QuadroFioDto>();
  readonly renomearZona = output<{ readonly zona: QuadroZonaDto; readonly nome: string }>();
  readonly excluirZona = output<QuadroZonaDto>();
  readonly abrirPagina = output<number>();
  /** "Quando" e linha do tempo (`quadro-09`). */
  readonly datar = output<{
    readonly lugarId: number;
    readonly quando: QuadroQuandoDto | null;
    readonly linhaZonaId: number | null;
  }>();
  /** "Só eu vejo" da página: quem confirma e grava é a tela. */
  readonly privacidadePagina = output<{
    readonly pagina: QuadroPaginaDto;
    readonly privado: boolean;
  }>();

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly limites = {
    titulo: QUADRO_NOTA_TITULO_MAXIMO,
    texto: QUADRO_NOTA_CONTEUDO_MAXIMO,
    rotulo: QUADRO_FIO_ROTULO_MAXIMO,
    ponto: QUADRO_ANCORA_ROTULO_MAXIMO,
    zona: QUADRO_ZONA_NOME_MAXIMO,
  };

  protected readonly lugar = computed(() => {
    const selecao = this.selecao();
    return selecao.tipo === 'lugar'
      ? (this.quadro().lugares.find((lugar) => lugar.id === selecao.id) ?? null)
      : null;
  });
  protected readonly fio = computed(() => {
    const selecao = this.selecao();
    return selecao.tipo === 'fio'
      ? (this.quadro().fios.find((fio) => fio.id === selecao.id) ?? null)
      : null;
  });
  protected readonly zona = computed(() => {
    const selecao = this.selecao();
    return selecao.tipo === 'zona'
      ? (this.quadro().zonas.find((zona) => zona.id === selecao.id) ?? null)
      : null;
  });

  /** A primeira linha do tempo do quadro — o caminho por teclado para entrar numa. */
  protected readonly linhaDisponivel = computed(
    () => this.quadro().zonas.find((zona) => zona.tipo === TipoQuadroZonaEnum.LINHA_DO_TEMPO) ?? null,
  );

  protected gravarQuando(lugar: QuadroLugarDto, quando: QuadroQuandoDto): void {
    this.datar.emit({ lugarId: lugar.id, quando, linhaZonaId: lugar.linhaZonaId });
  }

  protected readonly forma = computed(() => {
    const lugar = this.lugar();
    return lugar ? formaDoLugar(lugar) : null;
  });
  /** A foto de um quadro editável, com a imagem no lugar, aceita um ponto. */
  protected readonly podeMarcarPonto = computed(
    () =>
      this.editavel() && this.forma() === 'foto' && Boolean(this.lugar()?.documento?.imagemUrl),
  );
  protected readonly categoria = computed(() => {
    const lugar = this.lugar();
    return this.quadro().categorias.find((item) => item.id === lugar?.categoriaId) ?? null;
  });

  protected readonly cabecalho = computed(() => {
    if (this.fio()) return 'Ligação';
    if (this.zona()) return 'Zona';
    const lugar = this.lugar();
    const forma = this.forma();
    if (!lugar || !forma) return 'Item';
    const autor = autorDoLugar(lugar);
    return autor ? `${ROTULO_FORMA[forma]} · ${autor}` : ROTULO_FORMA[forma];
  });

  /** Os campos da nota, quando quem olha a pode alterar. */
  protected readonly notaEditavel = computed(() => {
    const nota = this.lugar()?.nota;
    return nota && podeEditarNota(this.leitor(), nota) ? nota : null;
  });
  protected readonly podeMarcarPrivada = computed(() => {
    const nota = this.notaEditavel();
    return nota !== null && podeMarcarPrivada(this.leitor(), nota);
  });

  protected readonly pagina = computed(() => this.lugar()?.pagina ?? null);
  protected readonly rotuloAbrirPagina = computed(() => {
    const pagina = this.pagina();
    return pagina && modoDaPagina(this.leitor(), pagina) !== 'LEITURA'
      ? 'Abrir e escrever'
      : 'Abrir página';
  });
  protected readonly podeAlterarPrivacidadeDaPagina = computed(() => {
    const pagina = this.pagina();
    return pagina !== null && podeAlterarPrivacidadeDaPagina(this.leitor(), pagina);
  });

  /** No quadro do mestre, um item que nasceu entre os jogadores. */
  protected readonly dosJogadores = computed(
    () => this.quadro().tipo === 'MESTRE' && (this.lugar()?.dosJogadores ?? false),
  );

  /** "Levar para o meu quadro": só o mestre lendo o quadro dos jogadores. */
  protected readonly podeLevar = computed(
    () => ehMestre(this.leitor()) && this.quadro().tipo === 'JOGADOR',
  );
  protected readonly jaNoMeuQuadro = computed(() => {
    const lugar = this.lugar();
    if (!lugar) return false;
    const itemId = idDoItem(lugar);
    return this.quadro().itensNoQuadroMestre.some(
      (item) => item.tipoItem === lugar.tipoItem && item.itemId === itemId,
    );
  });

  protected readonly pontasDoFio = computed(() => {
    const fio = this.fio();
    if (!fio) return '';
    const titulo = (id: number): string => {
      const lugar = this.quadro().lugares.find((item) => item.id === id);
      return lugar ? tituloDoLugar(lugar) : 'Item';
    };
    return `${titulo(fio.lugarOrigemId)} → ${titulo(fio.lugarDestinoId)}`;
  });

  /** O trecho de onde o fio sai; "apagado" quando já não está na página. */
  protected readonly trechoDoFio = computed(() => {
    const fio = this.fio();
    const ancora = fio ? trechoDeOrigem(fio) : null;
    if (!fio || !ancora) return null;
    const pagina = this.quadro().lugares.find((item) => item.id === fio.lugarOrigemId)?.pagina;
    const blocos = pagina ? blocosDoMarkdown(pagina.conteudoMarkdown, this.sanitizer) : [];
    return { citacao: ancora.citacao, apagado: resolverTrecho(ancora, blocos) === null };
  });

  /** O ponto da foto de onde o fio sai. */
  protected readonly pontoDoFio = computed(() => {
    const fio = this.fio();
    const ancora = fio ? pontoDeOrigem(fio) : null;
    if (!fio || !ancora) return null;
    const foto = this.quadro().lugares.find((item) => item.id === fio.lugarOrigemId)?.documento;
    return { rotulo: ancora.rotulo, remarcavel: Boolean(foto?.imagemUrl) };
  });

  protected readonly opcoesCategoria = computed<readonly SeletorOpcao[]>(() => [
    { valor: '', rotulo: 'Sem categoria' },
    ...this.quadro().categorias.map((categoria) => ({
      valor: String(categoria.id),
      rotulo: categoria.nome,
    })),
  ]);
  protected readonly controleCategoria = new FormControl<string>('', { nonNullable: true });

  // Campos em rascunho.
  protected readonly titulo = signal('');
  protected readonly texto = signal('');
  protected readonly privado = signal(false);
  protected readonly rotulo = signal('');
  protected readonly rotuloPonto = signal('');
  protected readonly nomeZona = signal('');

  private pendente: Rascunho | null = null;
  private espera: ReturnType<typeof setTimeout> | null = null;
  private chaveAtual = '';

  constructor() {
    effect(() => {
      const selecao = this.selecao();
      const lugar = this.lugar();
      const fio = this.fio();
      const zona = this.zona();
      untracked(() => {
        const chave = `${selecao.tipo}:${selecao.id}`;
        // Trocou de seleção: o que ficou digitado é gravado antes.
        if (chave !== this.chaveAtual) {
          this.gravarPendente(true);
          this.chaveAtual = chave;
        }
        if (!this.pendente) {
          this.titulo.set(lugar?.nota?.titulo ?? '');
          this.texto.set(lugar?.nota?.conteudoMarkdown ?? '');
          this.privado.set(lugar?.nota?.privado ?? false);
          this.rotulo.set(fio?.rotulo ?? '');
          this.rotuloPonto.set((fio && pontoDeOrigem(fio)?.rotulo) ?? '');
          this.nomeZona.set(zona?.nome ?? '');
        }
        this.controleCategoria.setValue(
          lugar?.categoriaId == null ? '' : String(lugar.categoriaId),
          { emitEvent: false },
        );
      });
    });

    this.controleCategoria.valueChanges.pipe(takeUntilDestroyed()).subscribe((valor) => {
      const lugar = this.lugar();
      if (lugar) {
        this.categorizar.emit({ lugarId: lugar.id, categoriaId: valor ? Number(valor) : null });
      }
    });
  }

  /** `ngOnDestroy`, e não `DestroyRef`: ali os `output()` já morreram e o rascunho se perderia. */
  ngOnDestroy(): void {
    this.gravarPendente(true);
  }

  /** Depois de remarcar, o foco volta para onde o pedido saiu. */
  focarRemarcar(): void {
    this.elemento.nativeElement.querySelector<HTMLButtonElement>('[data-remarcar]')?.focus();
  }

  /** Enter ou toque duplo no mural: o foco vem para o primeiro controle do inspetor. */
  focarPrimeiroCampo(): void {
    const raiz = this.elemento.nativeElement;
    const alvo =
      raiz.querySelector<HTMLInputElement>('[data-foco-inicial]') ??
      raiz.querySelector<HTMLElement>('.quadro-inspetor__corpo button:not(:disabled)') ??
      raiz.querySelector<HTMLElement>('button:not(:disabled)');
    alvo?.focus();
    if (alvo instanceof HTMLInputElement) alvo.select();
  }

  protected digitarNota(campo: 'titulo' | 'texto', evento: Event): void {
    const valor = (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
    (campo === 'titulo' ? this.titulo : this.texto).set(valor);
    this.agendarNota();
  }

  protected escolherPrivado(privado: boolean): void {
    if (privado === this.privado()) return;
    this.privado.set(privado);
    this.agendarNota();
    this.gravarPendente();
  }

  protected digitarRotulo(evento: Event): void {
    const fio = this.fio();
    if (!fio) return;
    this.rotulo.set((evento.target as HTMLInputElement).value);
    this.agendar({ tipo: 'fio', id: fio.id, rotulo: this.rotulo() });
  }

  protected digitarRotuloPonto(evento: Event): void {
    const fio = this.fio();
    if (!fio) return;
    this.rotuloPonto.set((evento.target as HTMLInputElement).value);
    this.agendar({ tipo: 'ponto', id: fio.id, rotulo: this.rotuloPonto() });
  }

  protected escolherPrivacidadeDaPagina(privado: boolean): void {
    const pagina = this.pagina();
    if (pagina && pagina.privado !== privado) this.privacidadePagina.emit({ pagina, privado });
  }

  protected escolherDuvida(duvida: boolean): void {
    const fio = this.fio();
    if (!fio || duvida === fio.duvida) return;
    // O rótulo do ponto não vai neste pedido: o pendente dele é gravado antes.
    if (this.pendente?.tipo === 'ponto') this.gravarPendente();
    this.cancelarPendente();
    this.alterarFio.emit({ id: fio.id, rotulo: this.rotulo().trim() || null, duvida });
  }

  protected digitarZona(evento: Event): void {
    const zona = this.zona();
    if (!zona) return;
    this.nomeZona.set((evento.target as HTMLInputElement).value);
    this.agendar({ tipo: 'zona', id: zona.id, nome: this.nomeZona() });
  }

  protected pedirCorte(fio: QuadroFioDto): void {
    this.cancelarPendente();
    this.cortarFio.emit(fio);
  }

  /**
   * Grava o rascunho agora (pausa, `blur`, troca de seleção, fechamento). Sem título o servidor
   * recusa: numa pausa o rascunho espera; saindo de vez (`definitivo`), o resto é gravado com o
   * título que a nota já tinha, para o texto não se perder.
   */
  gravarPendente(definitivo = false): void {
    const pendente = this.pendente;
    if (!pendente) return;
    if (pendente.tipo === 'nota' && !pendente.valor.titulo.trim()) {
      if (!definitivo) return;
      this.cancelarPendente();
      const nota = this.notaDoQuadro(pendente.valor.id);
      if (nota) this.alterarNota.emit({ ...pendente.valor, titulo: nota.titulo });
      return;
    }
    this.cancelarPendente();
    if (pendente.tipo === 'nota') {
      this.alterarNota.emit(pendente.valor);
      return;
    }
    if (pendente.tipo === 'fio') {
      const fio = this.quadro().fios.find((item) => item.id === pendente.id);
      const rotulo = pendente.rotulo.trim() || null;
      if (fio && rotulo !== fio.rotulo) {
        this.alterarFio.emit({ id: fio.id, rotulo, duvida: fio.duvida });
      }
      return;
    }
    if (pendente.tipo === 'ponto') {
      const fio = this.quadro().fios.find((item) => item.id === pendente.id);
      const ancora = fio ? pontoDeOrigem(fio) : null;
      const rotulo = pendente.rotulo.trim() || null;
      if (fio && ancora && rotulo !== ancora.rotulo) {
        this.alterarFio.emit({
          id: fio.id,
          rotulo: fio.rotulo,
          duvida: fio.duvida,
          ancoraOrigem: { ...ancora, rotulo },
        });
      }
      return;
    }
    const zona = this.quadro().zonas.find((item) => item.id === pendente.id);
    const nome = pendente.nome.trim();
    if (zona && nome && nome !== zona.nome) this.renomearZona.emit({ zona, nome });
  }

  private notaDoQuadro(id: number): QuadroNotaDto | null {
    return (
      this.quadro().lugares.find((lugar) => lugar.nota?.id === id)?.nota ??
      this.quadro().notasSoltas.find((nota) => nota.id === id) ??
      null
    );
  }

  private agendarNota(): void {
    const nota = this.notaEditavel();
    if (!nota) return;
    this.agendar({
      tipo: 'nota',
      valor: {
        id: nota.id,
        titulo: this.titulo(),
        conteudoMarkdown: this.texto(),
        privado: this.privado(),
      },
    });
  }

  private agendar(rascunho: Rascunho): void {
    this.cancelarPendente();
    this.pendente = rascunho;
    this.espera = setTimeout(() => this.gravarPendente(), ESPERA_DIGITACAO_MS);
  }

  private cancelarPendente(): void {
    if (this.espera) clearTimeout(this.espera);
    this.espera = null;
    this.pendente = null;
  }
}
