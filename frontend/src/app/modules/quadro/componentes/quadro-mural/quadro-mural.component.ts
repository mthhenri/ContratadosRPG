import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  type OnDestroy,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import type {
  QuadroAncoraTrechoDto,
  QuadroCategoriaDto,
  QuadroDto,
  QuadroFioDto,
  QuadroLugarDto,
  QuadroZonaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { QuadroAncoraTipoEnum } from '@contratados-rpg/shared/enums';
import {
  QUADRO_ZONA_LARGURA_MAXIMA,
  QUADRO_ZONA_LARGURA_MINIMA,
  formatarQuadroQuando,
} from '@contratados-rpg/shared/validators';
import {
  type QuadroCaixaDaImagem,
  posicionarPonto,
  resolverTrecho,
} from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';

import {
  type FormaDoItem,
  type LeitorDoQuadro,
  ROTULO_FORMA,
  ehPrivado,
  formaDoLugar,
  seloPrivado,
  tituloDoLugar,
} from '../../quadro-apresentacao';
import {
  type Ponto,
  type Retangulo,
  type Vista,
  ampliarNoPonto,
  centralizar,
  curvaDoFio,
  enquadrar,
  paraMundo,
  passouDoLimiar,
  pontoCoberto,
  pontoDoAlfinete,
  pontoDoTrecho,
  pontoNoPapelGirado,
} from '../../quadro-geometria';
import { type QuadroLembrado, gravarVista, lerVista } from '../../quadro-preferencias';
import type {
  ChaveDeMovel,
  FioPuxadoPorOutro,
  MaoNoQuadro,
  SeguradoPorOutro,
} from '../../quadro-presenca';
import type { MaoLocal } from '../../quadro-presenca.store';
import { extrairBlocos, pontoDeOrigem, trechoDeOrigem } from '../../quadro-trecho';
import { FAIXA_ALTURA, type FaixaDaLinha, faixaSob, montarLinhas } from '../../quadro-tempo';
import { QuadroPapel } from '../quadro-papel/quadro-papel.component';

/** O que está selecionado — é o que o inspetor mostra. */
export interface SelecaoDoQuadro {
  readonly tipo: 'lugar' | 'fio' | 'zona';
  readonly id: number;
}

/** Destaque pedido pela legenda: uma categoria, ou os itens da Biblioteca. */
export type DestaqueDoQuadro = number | 'biblioteca' | null;

interface ItemDesenhado {
  readonly lugar: QuadroLugarDto;
  readonly x: number;
  readonly y: number;
  readonly forma: FormaDoItem;
  readonly categoria: QuadroCategoriaDto | null;
  readonly papel: string;
  readonly privado: boolean;
  readonly seloPrivado: string | null;
  readonly dosJogadores: boolean;
  readonly rotuloAcessivel: string;
  readonly apagado: boolean;
  /** Na mão de outra pessoa (`quadro-06`). */
  readonly seguro: SeguradoPorOutro | null;
}

interface ZonaDesenhada {
  readonly zona: QuadroZonaDto;
  readonly x: number;
  readonly y: number;
  readonly seguro: SeguradoPorOutro | null;
}

interface FioDesenhado {
  readonly fio: QuadroFioDto;
  readonly caminho: string;
  readonly meio: Ponto;
  readonly rotuloAcessivel: string;
}

/** Um bloco da folha pintada; `topo` é `null` enquanto não há layout para medir. */
interface BlocoMedido {
  readonly texto: string;
  readonly topo: number | null;
}

interface PinoDeTrecho {
  readonly indice: number;
  readonly topo: number;
  readonly ligado: boolean;
  readonly rotulo: string;
  readonly ancora: QuadroAncoraTrechoDto;
}

/** O ponto de uma foto de onde um fio sai (`quadro-05`). */
interface PontoDeFoto {
  readonly fioId: number;
  readonly lugarId: number;
  /** Dentro do papel, sem a rotação, que a camada dos pinos aplica. */
  readonly noPapel: Ponto;
  /** No mundo, já girado: é de onde o fio sai. */
  readonly saida: Ponto;
  readonly dica: string;
  readonly rotuloAcessivel: string;
}

type Movel = 'lugar' | 'zona';

interface Deslocamento {
  readonly tipo: Movel;
  readonly id: number;
  readonly posicao: Ponto;
}

type Gesto =
  | {
      readonly tipo: 'vista';
      readonly inicio: Ponto;
      readonly vistaInicial: Vista;
      readonly toque: boolean;
      /** Toque no fundo (limpa a seleção); num item em só leitura, não. */
      readonly noFundo: boolean;
      moveu: boolean;
    }
  | {
      readonly tipo: Movel;
      readonly id: number;
      readonly inicio: Ponto;
      readonly origem: Ponto;
      readonly toque: boolean;
      moveu: boolean;
    }
  | {
      readonly tipo: 'fio';
      readonly origemId: number;
      /** Puxado do pino de um trecho. */
      readonly ancora: QuadroAncoraTrechoDto | null;
      readonly ponto: Ponto | null;
      readonly inicio: Ponto;
      readonly toque: boolean;
      moveu: boolean;
    }
  | {
      readonly tipo: 'pinca';
      readonly distancia: number;
      readonly centro: Ponto;
      readonly vistaInicial: Vista;
    }
  /** Item na mão de outra pessoa: arrastar só avisa quem o segura. */
  | {
      readonly tipo: 'bloqueado';
      readonly nome: string;
      readonly inicio: Ponto;
      readonly toque: boolean;
      moveu: boolean;
    }
  /** A alça de largura de uma linha do tempo (`quadro-09`). */
  | {
      readonly tipo: 'alca';
      readonly zonaId: number;
      readonly inicio: Ponto;
      readonly larguraInicial: number;
      readonly toque: boolean;
      moveu: boolean;
    }
  /** Resto de uma pinça: o dedo que sobrou não arrasta nada. */
  | { readonly tipo: 'nenhum' };

/** Item solto sem "Quando" esperando a resposta de quem soltou. */
export interface ItemPendente {
  readonly lugarId: number;
  readonly posicao: Ponto;
}

/** Passo das setas na alça de largura. */
const PASSO_LARGURA = 80;

/** Passo das setas, em unidades do quadro; com Shift, o maior. */
const PASSO_TECLADO = 10;
const PASSO_TECLADO_LONGO = 40;
/** As setas gravam uma vez, depois que a tecla sossega. */
const ESPERA_TECLADO_MS = 450;
/** Toque duplo detectado no próprio `pointerdown` (a captura engole o `dblclick`). */
const TOQUE_DUPLO_MS = 350;
const ESPERA_VISTA_MS = 300;

/** Altura que a legenda flutuante ocupa embaixo, com a margem dela. */
const FAIXA_DA_LEGENDA = 56;
/** Altura estimada de um papel antes de medido (enquadrar um quadro ainda não pintado). */
const ALTURA_ESTIMADA = 160;
/** Quanto do trecho entra no nome acessível do pino. */
const RESUMO_DO_TRECHO = 60;

/** Distância de um elemento ao canto do papel, em layout: o zoom e a rotação não a mudam. */
function posicaoNoPapel(alvo: HTMLElement, papel: HTMLElement): Ponto {
  let x = 0;
  let y = 0;
  let atual: Element | null | undefined = alvo;
  while (atual && atual !== papel) {
    x += (atual as HTMLElement).offsetLeft;
    y += (atual as HTMLElement).offsetTop;
    atual = (atual as HTMLElement).offsetParent;
  }
  return { x, y };
}

function medidasIguais<T>(a: ReadonlyMap<number, T>, b: ReadonlyMap<number, T>): boolean {
  return a.size === b.size && JSON.stringify([...a]) === JSON.stringify([...b]);
}

let sequenciaMural = 0;

/**
 * O mural (`quadro-02`): a cortiça, os papéis, os fios e as etiquetas de zona, com os gestos —
 * arrastar o fundo move a vista, roda e pinça dão zoom no ponto, arrastar um papel o move, puxar o
 * alfinete (do item ou de um trecho de página) cria um fio — e o teclado: setas movem, Enter abre, Delete tira.
 *
 * Só apresenta e traduz gestos: quem grava é quem escuta os eventos. Os papéis, o pino, as zonas e
 * as etiquetas são o **objeto** do quadro (exceção sancionada, `DESIGN.md`), não controles da
 * biblioteca.
 *
 * **Desenho:** papéis em DOM (foco, leitor de tela e texto nativos) e fios num `<svg>` único,
 * dentro de um "mundo" movido por `transform`. Medido com 300 itens e 600 fios (relatório da
 * `quadro-02`): com a camada promovida só durante o gesto, pan e zoom custam menos que em canvas, e
 * o arrasto atualiza só os fios do papel movido.
 */
@Component({
  selector: 'app-quadro-mural',
  imports: [Icone, QuadroPapel, Tooltip],
  templateUrl: './quadro-mural.component.html',
  styleUrl: './quadro-mural.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuadroMural implements OnDestroy {
  readonly quadro = input.required<QuadroDto>();
  readonly leitor = input.required<LeitorDoQuadro>();
  readonly editavel = input(false);
  readonly novas = input<ReadonlySet<number>>(new Set());
  /** Itens com o destaque "Chegou agora" e o aviso de que alguém interagiu com um deles. */
  readonly chegadas = input<ReadonlySet<number>>(new Set());
  readonly tocou = output<number>();
  readonly selecao = input<SelecaoDoQuadro | null>(null);
  /** Modo "Ligar": tocar (ou Enter) em dois itens cria o fio. */
  readonly ligando = input(false);
  readonly origemLigacao = input<number | null>(null);
  readonly destaque = input<DestaqueDoQuadro>(null);
  /** Qual quadro, para lembrar a vista neste navegador. */
  readonly lembrar = input.required<QuadroLembrado>();
  // Presença ao vivo (`quadro-06`): o que as outras pessoas estão fazendo.
  readonly maos = input<readonly MaoNoQuadro[]>([]);
  readonly segurados = input<ReadonlyMap<ChaveDeMovel, SeguradoPorOutro>>(new Map());
  readonly posicoesRemotas = input<ReadonlyMap<ChaveDeMovel, Ponto>>(new Map());
  readonly fiosRemotos = input<readonly FioPuxadoPorOutro[]>([]);
  /** Segura no lugar o item que espera um "Quando". */
  readonly pendente = input<ItemPendente | null>(null);

  /** Item solto sobre uma faixa; `tela` é o ponto de soltura dentro do mural. */
  readonly soltarNaLinha = output<{
    readonly lugar: QuadroLugarDto;
    readonly zonaId: number;
    readonly posicao: Ponto;
    readonly tela: Ponto;
  }>();
  readonly tirarDaLinha = output<{ readonly lugar: QuadroLugarDto; readonly posicao: Ponto }>();
  /** Seta num item da linha: o "Quando" vizinho. */
  readonly passarNaLinha = output<{ readonly lugar: QuadroLugarDto; readonly direcao: -1 | 1 }>();
  readonly redimensionarZona = output<{ readonly zona: QuadroZonaDto; readonly largura: number }>();

  /** A própria mão mudou. */
  readonly anunciar = output<MaoLocal>();
  /** Tentativa de arrastar o que outra pessoa segura. */
  readonly bloqueado = output<string>();

  readonly selecionar = output<SelecaoDoQuadro | null>();
  /** Enter ou toque duplo: abrir o inspetor com o foco dentro dele. */
  readonly abrir = output<SelecaoDoQuadro>();
  readonly moverLugar = output<{ readonly lugar: QuadroLugarDto; readonly posicao: Ponto }>();
  readonly moverZona = output<{ readonly zona: QuadroZonaDto; readonly posicao: Ponto }>();
  readonly ligar = output<{
    readonly origemId: number;
    readonly destinoId: number;
    readonly ancora: QuadroAncoraTrechoDto | null;
  }>();
  /** Enter, Espaço ou toque no modo Ligar sobre o pino de um trecho. */
  readonly escolherTrecho = output<{
    readonly origemId: number;
    readonly ancora: QuadroAncoraTrechoDto;
  }>();
  readonly alvoDeLigacao = output<number>();
  readonly cancelarLigacao = output<void>();
  /** Delete num papel, fio ou zona focados. */
  readonly remover = output<SelecaoDoQuadro>();

  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');
  private readonly injector = inject(Injector);

  protected readonly idBase = `quadro-mural-${(sequenciaMural += 1)}`;
  protected readonly vista = signal<Vista>({ x: 0, y: 0, escala: 1 });
  protected readonly emGesto = signal(false);
  protected readonly arrastando = signal(false);
  private readonly deslocamento = signal<Deslocamento | null>(null);
  private readonly pontaSolta = signal<{ origem: Ponto; ponta: Ponto } | null>(null);
  private readonly larguraEmAjuste = signal<{ zonaId: number; largura: number } | null>(null);
  /** Blocos das folhas de página, medidos depois de pintadas. */
  private readonly medidas = signal<ReadonlyMap<number, readonly BlocoMedido[]>>(new Map(), {
    equal: medidasIguais,
  });
  /** Onde a imagem de cada foto está desenhada dentro do papel; sem layout, não entra. */
  private readonly imagens = signal<ReadonlyMap<number, QuadroCaixaDaImagem>>(new Map(), {
    equal: medidasIguais,
  });
  private observador: ResizeObserver | null = null;
  private destruido = false;
  protected readonly medirFolhas = (): void => this.medir();
  /** Altura de cada papel, para saber o que ele cobre. */
  private readonly alturas = signal<ReadonlyMap<number, number>>(new Map(), {
    equal: (a, b) => a.size === b.size && [...a].every(([id, altura]) => b.get(id) === altura),
  });
  private readonly focado = signal<number | null>(null);

  private readonly ponteiros = new Map<number, Ponto>();
  private gesto: Gesto = { tipo: 'nenhum' };
  private ultimoToque: { readonly chave: string; readonly instante: number } | null = null;
  private esperaGesto: ReturnType<typeof setTimeout> | null = null;
  private esperaTeclado: ReturnType<typeof setTimeout> | null = null;
  private esperaVista: ReturnType<typeof setTimeout> | null = null;
  private vistaPronta: string | null = null;

  protected readonly transformacao = computed(() => {
    const { x, y, escala } = this.vista();
    return `translate(${x}px, ${y}px) scale(${escala})`;
  });
  /** Alvos de toque do pino em pixels de **tela**: o CSS divide pela escala. */
  protected readonly escala = computed(() => this.vista().escala);

  /** As faixas das linhas do tempo e onde cada item delas cai. */
  protected readonly linhas = computed(() => {
    const alturas = this.alturas();
    return montarLinhas(
      this.zonas(),
      this.quadro().lugares,
      (id) => alturas.get(id) || ALTURA_ESTIMADA,
      this.larguraEmAjuste(),
    );
  });
  protected readonly alturaDaFaixa = FAIXA_ALTURA;

  protected readonly itens = computed<readonly ItemDesenhado[]>(() => {
    const quadro = this.quadro();
    const leitor = this.leitor();
    const categorias = new Map(quadro.categorias.map((categoria) => [categoria.id, categoria]));
    const movido = this.deslocamento();
    const destaque = this.destaque();
    const remotas = this.posicoesRemotas();
    const segurados = this.segurados();
    const naLinha = this.linhas().posicoes;
    const pendente = this.pendente();
    return quadro.lugares.map((gravado) => {
      const calculada = naLinha.get(gravado.id) ?? null;
      // Na linha o papel fica reto, e todos os consumidores leem a posição calculada.
      const lugar = calculada
        ? { ...gravado, rotacao: 0, posicaoX: calculada.x, posicaoY: calculada.y }
        : gravado;
      const forma = formaDoLugar(lugar);
      const categoria =
        lugar.categoriaId === null ? null : (categorias.get(lugar.categoriaId) ?? null);
      const posicao =
        movido?.tipo === 'lugar' && movido.id === lugar.id
          ? movido.posicao
          : pendente?.lugarId === lugar.id
            ? pendente.posicao
            : (remotas.get(`lugar:${lugar.id}`) ?? { x: lugar.posicaoX, y: lugar.posicaoY });
      const seguro = segurados.get(`lugar:${lugar.id}`) ?? null;
      const privado = ehPrivado(lugar);
      const selo = seloPrivado(leitor, lugar);
      const dosJogadores = quadro.tipo === 'MESTRE' && lugar.dosJogadores;
      return {
        lugar,
        x: posicao.x,
        y: posicao.y,
        forma,
        categoria,
        papel:
          forma === 'nota'
            ? categoria
              ? `var(--quadro-papel-${categoria.cor})`
              : 'var(--quadro-papel-sem)'
            : `var(--quadro-papel-${forma})`,
        privado,
        seloPrivado: selo,
        dosJogadores,
        rotuloAcessivel: [
          `${ROTULO_FORMA[forma]}: ${tituloDoLugar(lugar)}`,
          categoria?.nome,
          lugar.quando ? formatarQuadroQuando(lugar.quando) : null,
          lugar.linhaZonaId !== null ? 'na linha do tempo' : null,
          selo?.toLowerCase(),
          dosJogadores ? 'dos jogadores' : null,
          this.novas().has(lugar.id) ? 'nova' : null,
          lugar.presoPeloMestre ? 'do mestre' : null,
          this.chegadas().has(lugar.id) ? 'chegou agora' : null,
          seguro ? `na mão de ${seguro.nome}` : null,
        ]
          .filter(Boolean)
          .join(', '),
        apagado:
          destaque !== null &&
          (destaque === 'biblioteca'
            ? forma !== 'documento' && forma !== 'foto'
            : lugar.categoriaId !== destaque),
        seguro,
      };
    });
  });

  protected readonly zonas = computed<readonly ZonaDesenhada[]>(() => {
    const movido = this.deslocamento();
    const remotas = this.posicoesRemotas();
    const segurados = this.segurados();
    return this.quadro().zonas.map((zona) => {
      const posicao =
        movido?.tipo === 'zona' && movido.id === zona.id
          ? movido.posicao
          : (remotas.get(`zona:${zona.id}`) ?? { x: zona.posicaoX, y: zona.posicaoY });
      const seguro = segurados.get(`zona:${zona.id}`) ?? null;
      return { zona, x: posicao.x, y: posicao.y, seguro };
    });
  });

  private readonly alfinetes = computed(
    () =>
      new Map(
        this.itens().map((item) => [
          item.lugar.id,
          {
            x: item.x,
            y: item.y,
            largura: item.lugar.largura,
            rotacao: item.lugar.rotacao,
            ponto: pontoDoAlfinete(item.x, item.y, item.lugar.largura),
            titulo: tituloDoLugar(item.lugar),
          },
        ]),
      ),
  );

  /** Para cada fio que sai de um trecho ainda presente, o índice do bloco. */
  private readonly blocosDosFios = computed(() => {
    const medidas = this.medidas();
    return new Map(
      this.quadro().fios.flatMap((fio) => {
        const blocos = medidas.get(fio.lugarOrigemId);
        const ancora = trechoDeOrigem(fio);
        if (!ancora || !blocos) return [];
        const indice = resolverTrecho(
          ancora,
          blocos.map((bloco) => bloco.texto),
        );
        return indice === null ? [] : [[fio.id, indice] as const];
      }),
    );
  });

  /** Pinos na margem das folhas: todos para quem edita; só os ligados para quem lê. */
  protected readonly pinosDeTrecho = computed(() => {
    const blocosDosFios = this.blocosDosFios();
    const ligados = new Set(
      this.quadro().fios.flatMap((fio) => {
        const indice = blocosDosFios.get(fio.id);
        return indice === undefined ? [] : [`${fio.lugarOrigemId}:${indice}`];
      }),
    );
    const editavel = this.editavel();
    return new Map(
      [...this.medidas()].map(([lugarId, blocos]) => [
        lugarId,
        blocos.flatMap((bloco, indice): PinoDeTrecho[] => {
          const ligado = ligados.has(`${lugarId}:${indice}`);
          if (bloco.topo === null || (!editavel && !ligado)) return [];
          const resumo =
            bloco.texto.length > RESUMO_DO_TRECHO
              ? `${bloco.texto.slice(0, RESUMO_DO_TRECHO).trimEnd()}…`
              : bloco.texto;
          const ancora: QuadroAncoraTrechoDto = {
            tipo: QuadroAncoraTipoEnum.TRECHO,
            citacao: bloco.texto,
            indiceBloco: indice,
          };
          const rotulo = `Puxar um fio deste trecho: ${resumo}`;
          return [{ indice, topo: bloco.topo, ligado, rotulo, ancora }];
        }),
      ]),
    );
  });

  /** Por fio que sai de um ponto de foto já medida; sem medida, o fio sai do alfinete. */
  private readonly pontos = computed(() => {
    const alfinetes = this.alfinetes();
    const imagens = this.imagens();
    return new Map(
      this.quadro().fios.flatMap((fio) => {
        const ancora = pontoDeOrigem(fio);
        const papel = alfinetes.get(fio.lugarOrigemId);
        const imagem = imagens.get(fio.lugarOrigemId);
        const destino = alfinetes.get(fio.lugarDestinoId);
        if (!ancora || !papel || !imagem || !destino) return [];
        const noPapel = posicionarPonto(ancora, imagem);
        const nome = ancora.rotulo ? `Ponto na foto: ${ancora.rotulo}` : 'Ponto na foto';
        const ponto: PontoDeFoto = {
          fioId: fio.id,
          lugarId: fio.lugarOrigemId,
          noPapel,
          saida: pontoNoPapelGirado(papel, noPapel),
          dica: ancora.rotulo ?? 'Ponto na foto',
          rotuloAcessivel: `${nome}, fio de ${papel.titulo} a ${destino.titulo}`,
        };
        return [[fio.id, ponto] as const];
      }),
    );
  });

  protected readonly pontosDeFoto = computed(() => {
    const porLugar = new Map<number, PontoDeFoto[]>();
    for (const ponto of this.pontos().values()) {
      porLugar.set(ponto.lugarId, [...(porLugar.get(ponto.lugarId) ?? []), ponto]);
    }
    return porLugar;
  });

  /**
   * Pinos escondidos por um papel de cima: eles ficam numa camada própria, acima dos fios, e sem
   * isto atravessariam o papel que cobre o dono. Chave `lugar` (alfinete), `lugar:bloco` ou
   * `ponto:fio`.
   */
  protected readonly pinosCobertos = computed(() => {
    const itens = this.itens();
    const alturas = this.alturas();
    const selecao = this.selecao();
    const selecionado = selecao?.tipo === 'lugar' ? selecao.id : null;
    const papeis = itens.map(({ x, y, lugar }) => ({
      x,
      y,
      largura: lugar.largura,
      altura: alturas.get(lugar.id) ?? 0,
      // Espelha os `z-index` de `.quadro-mural__item`.
      nivel:
        lugar.id === selecionado && this.arrastando()
          ? 3
          : lugar.id === this.focado()
            ? 2
            : lugar.id === selecionado
              ? 1
              : 0,
    }));
    const cobertos = new Set<string>();
    itens.forEach(({ x, y, lugar }, ordem) => {
      if (pontoCoberto(papeis, ordem, pontoDoAlfinete(x, y, lugar.largura))) {
        cobertos.add(`${lugar.id}`);
      }
      this.medidas()
        .get(lugar.id)
        ?.forEach(({ topo }, indice) => {
          if (topo === null) return;
          if (pontoCoberto(papeis, ordem, pontoDoTrecho(x, y, lugar.largura, topo))) {
            cobertos.add(`${lugar.id}:${indice}`);
          }
        });
      for (const ponto of this.pontosDeFoto().get(lugar.id) ?? []) {
        if (pontoCoberto(papeis, ordem, ponto.saida)) cobertos.add(`ponto:${ponto.fioId}`);
      }
    });
    return cobertos;
  });

  protected readonly fios = computed<readonly FioDesenhado[]>(() => {
    const alfinetes = this.alfinetes();
    const blocosDosFios = this.blocosDosFios();
    const medidas = this.medidas();
    const pontos = this.pontos();
    return this.quadro().fios.flatMap((fio) => {
      const origem = alfinetes.get(fio.lugarOrigemId);
      const destino = alfinetes.get(fio.lugarDestinoId);
      if (!origem || !destino) return [];
      // Trecho apagado ou ainda não medido: o fio sai do pino da página.
      const indice = blocosDosFios.get(fio.id);
      const topo =
        indice === undefined ? null : (medidas.get(fio.lugarOrigemId)?.[indice]?.topo ?? null);
      const saida =
        pontos.get(fio.id)?.saida ??
        (topo === null ? origem.ponto : pontoDoTrecho(origem.x, origem.y, origem.largura, topo));
      const curva = curvaDoFio(saida, destino.ponto);
      return [
        {
          fio,
          caminho: curva.caminho,
          meio: curva.meio,
          rotuloAcessivel: [
            `Fio de ${origem.titulo} a ${destino.titulo}`,
            fio.rotulo,
            fio.duvida ? 'em dúvida' : null,
          ]
            .filter(Boolean)
            .join(', '),
        },
      ];
    });
  });

  /** Fios que outras pessoas estão puxando: do pino (ou do trecho) até a mão delas. */
  protected readonly fiosDeOutros = computed(() => {
    const alfinetes = this.alfinetes();
    const medidas = this.medidas();
    return this.fiosRemotos().flatMap((fio) => {
      const origem = alfinetes.get(fio.origemId);
      if (!origem) return [];
      const topo = fio.bloco === null ? null : (medidas.get(fio.origemId)?.[fio.bloco]?.topo ?? null);
      const saida =
        topo === null ? origem.ponto : pontoDoTrecho(origem.x, origem.y, origem.largura, topo);
      return [{ conexaoId: fio.conexaoId, caminho: curvaDoFio(saida, fio.ponta).caminho }];
    });
  });

  protected readonly fioPuxado = computed(() => {
    const solta = this.pontaSolta();
    return solta ? curvaDoFio(solta.origem, solta.ponta).caminho : null;
  });

  constructor() {
    // Trocar de quadro (o mestre) restaura a vista lembrada, ou enquadra na primeira visita.
    effect(() => {
      const alvo = this.lembrar();
      const chave = `${alvo.campanhaId}:${alvo.quadro}:${alvo.usuarioId}`;
      untracked(() => {
        if (chave === this.vistaPronta) return;
        this.vistaPronta = chave;
        const lembrada = lerVista(alvo);
        if (lembrada) {
          this.vista.set(lembrada);
        } else {
          afterNextRender(() => this.aplicarEnquadramento(), { injector: this.injector });
        }
      });
    });
    // Folha repintada (texto ou itens novos): mede de novo com o DOM já assentado.
    afterRenderEffect(() => {
      this.quadro();
      untracked(() => this.observarFolhas());
    });
    // Fonte que chega muda a quebra das linhas.
    void document.fonts?.ready.then(this.medirFolhas);
    document.fonts?.addEventListener('loadingdone', this.medirFolhas);
  }

  /** Grava o que as setas moveram antes de os `output()` morrerem. */
  ngOnDestroy(): void {
    this.gravarTeclado();
    this.destruido = true;
    this.observador?.disconnect();
    document.fonts?.removeEventListener('loadingdone', this.medirFolhas);
    if (this.esperaGesto) clearTimeout(this.esperaGesto);
    if (this.esperaVista) clearTimeout(this.esperaVista);
  }

  // ── Comandos da tela ───────────────────────────────────────────────────

  /** "Ver tudo": papéis e zonas com folga. */
  enquadrarTudo(): void {
    this.aplicarEnquadramento();
    this.lembrarVista();
  }

  /** O ponto do quadro no meio da tela — onde nascem notas e zonas novas. */
  centroVisivel(): Ponto {
    const { clientWidth, clientHeight } = this.area().nativeElement;
    return paraMundo(this.vista(), { x: clientWidth / 2, y: clientHeight / 2 });
  }

  /** Centraliza o papel e o foca. */
  irAte(lugarId: number): void {
    const item = this.itens().find((candidato) => candidato.lugar.id === lugarId);
    if (!item) return;
    const elemento = this.elemento('lugar', lugarId);
    this.centralizarCaixa(item.x, item.y, item.lugar.largura, elemento);
    elemento?.focus({ preventScroll: true });
  }

  focar(tipo: SelecaoDoQuadro['tipo'], id: number): void {
    this.elemento(tipo, id)?.focus({ preventScroll: true });
  }

  // ── Ponteiro ───────────────────────────────────────────────────────────

  protected aoPressionar(evento: PointerEvent): void {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    this.pressionar(evento);
    this.anunciarMao(this.posicaoNaArea(evento));
  }

  private pressionar(evento: PointerEvent): void {
    const posicao = this.posicaoNaArea(evento);
    this.ponteiros.set(evento.pointerId, posicao);
    if (this.ponteiros.size === 2) {
      this.iniciarPinca(evento);
      return;
    }
    if (this.ponteiros.size > 2) return;

    const alvo = evento.target as Element;
    const toque = evento.pointerType !== 'mouse';
    const alcaId = this.idDo(alvo, 'alca');
    const faixa = this.linhas().faixas.find((candidata) => candidata.zonaId === alcaId);
    if (faixa && this.editavel()) {
      this.gesto = {
        tipo: 'alca',
        zonaId: faixa.zonaId,
        inicio: posicao,
        larguraInicial: faixa.largura,
        toque,
        moveu: false,
      };
      this.capturar(evento);
      return;
    }
    // Os pinos vivem numa camada própria, acima dos fios: levam o item em `data-ponta`.
    const lugarId = this.idDo(alvo, 'lugar') ?? this.idDo(alvo, 'ponta');
    const zonaId = this.idDo(alvo, 'zona');
    const fioId = this.idDo(alvo, 'fio');

    // A etiqueta do fio é um botão: o clique dela seleciona, sem captura que o engula.
    if (fioId !== null) {
      this.gesto = { tipo: 'nenhum' };
      if (!alvo.closest('button')) this.selecionar.emit({ tipo: 'fio', id: fioId });
      return;
    }

    if (lugarId !== null) {
      const trecho = this.trechoSob(alvo, lugarId);
      if (this.ligando()) {
        this.gesto = { tipo: 'nenhum' };
        if (trecho) this.escolherTrecho.emit({ origemId: lugarId, ancora: trecho.ancora });
        else this.alvoDeLigacao.emit(lugarId);
        return;
      }
      if ((trecho || alvo.closest('[data-pino]')) && this.editavel()) {
        const alfinete = this.alfinetes().get(lugarId);
        const ponto =
          alfinete && trecho
            ? pontoDoTrecho(alfinete.x, alfinete.y, alfinete.largura, trecho.topo)
            : (alfinete?.ponto ?? null);
        this.gesto = {
          tipo: 'fio',
          origemId: lugarId,
          ancora: trecho?.ancora ?? null,
          ponto,
          inicio: posicao,
          toque,
          moveu: false,
        };
        this.capturar(evento);
        evento.preventDefault();
        return;
      }
      if (this.tocouDuasVezes(`lugar:${lugarId}`)) {
        this.gesto = { tipo: 'nenhum' };
        // O que se abre pode cobrir o mural antes de o dedo subir: sem o `pointerup` aqui, o
        // ponteiro ficaria preso e o toque seguinte viraria pinça.
        this.ponteiros.delete(evento.pointerId);
        this.abrir.emit({ tipo: 'lugar', id: lugarId });
        return;
      }
      this.selecionar.emit({ tipo: 'lugar', id: lugarId });
      const item = this.itens().find((candidato) => candidato.lugar.id === lugarId);
      if (this.recusarArrasto(`lugar:${lugarId}`, posicao, toque, evento)) return;
      if (item && this.editavel()) {
        this.gravarTeclado();
        this.gesto = {
          tipo: 'lugar',
          id: lugarId,
          inicio: posicao,
          origem: { x: item.x, y: item.y },
          toque,
          moveu: false,
        };
        this.capturar(evento);
        return;
      }
    } else if (zonaId !== null) {
      this.selecionar.emit({ tipo: 'zona', id: zonaId });
      const zona = this.quadro().zonas.find((candidata) => candidata.id === zonaId);
      if (this.recusarArrasto(`zona:${zonaId}`, posicao, toque, evento)) return;
      if (zona && this.editavel()) {
        this.gravarTeclado();
        this.gesto = {
          tipo: 'zona',
          id: zonaId,
          inicio: posicao,
          origem: { x: zona.posicaoX, y: zona.posicaoY },
          toque,
          moveu: false,
        };
        this.capturar(evento);
        return;
      }
    }

    // Fundo — ou item em só leitura: o arrasto move a vista.
    this.gesto = {
      tipo: 'vista',
      inicio: posicao,
      vistaInicial: this.vista(),
      toque,
      noFundo: lugarId === null && zonaId === null,
      moveu: false,
    };
    this.capturar(evento);
  }

  protected aoMover(evento: PointerEvent): void {
    const posicao = this.posicaoNaArea(evento);
    if (!this.ponteiros.has(evento.pointerId)) {
      // O mouse passeando também é a mão.
      if (evento.pointerType === 'mouse') this.anunciarMao(posicao);
      return;
    }
    this.ponteiros.set(evento.pointerId, posicao);
    this.arrastar(posicao);
    this.anunciarMao(posicao);
  }

  /** O mouse saiu do mural sem nada na mão. */
  protected aoSairDoMural(evento: PointerEvent): void {
    if (evento.pointerType === 'mouse' && this.ponteiros.size === 0) this.anunciarMao(null);
  }

  private arrastar(posicao: Ponto): void {
    const gesto = this.gesto;
    if (gesto.tipo === 'bloqueado') {
      if (!gesto.moveu && passouDoLimiar(gesto.inicio, posicao, gesto.toque)) {
        gesto.moveu = true;
        this.bloqueado.emit(gesto.nome);
      }
      return;
    }

    if (gesto.tipo === 'pinca') {
      const medida = this.medirPinca();
      if (!medida) return;
      const ampliada = ampliarNoPonto(
        gesto.vistaInicial,
        gesto.centro,
        medida.distancia / gesto.distancia,
      );
      this.marcarGesto();
      this.vista.set({
        escala: ampliada.escala,
        x: ampliada.x + medida.centro.x - gesto.centro.x,
        y: ampliada.y + medida.centro.y - gesto.centro.y,
      });
      return;
    }
    if (gesto.tipo === 'fio') {
      if (!gesto.moveu && !passouDoLimiar(gesto.inicio, posicao, gesto.toque)) return;
      gesto.moveu = true;
      if (gesto.ponto) {
        this.pontaSolta.set({ origem: gesto.ponto, ponta: paraMundo(this.vista(), posicao) });
      }
      return;
    }
    if (gesto.tipo === 'nenhum') return;
    if (gesto.tipo === 'alca') {
      if (!gesto.moveu && !passouDoLimiar(gesto.inicio, posicao, gesto.toque)) return;
      gesto.moveu = true;
      this.larguraEmAjuste.set({
        zonaId: gesto.zonaId,
        largura: this.limitarLargura(
          gesto.larguraInicial + (posicao.x - gesto.inicio.x) / this.vista().escala,
          this.linhas().faixas.find((faixa) => faixa.zonaId === gesto.zonaId)?.larguraDasColunas,
        ),
      });
      return;
    }

    if (!gesto.moveu) {
      if (!passouDoLimiar(gesto.inicio, posicao, gesto.toque)) return;
      gesto.moveu = true;
      this.arrastando.set(true);
    }
    const delta = { x: posicao.x - gesto.inicio.x, y: posicao.y - gesto.inicio.y };
    if (gesto.tipo === 'vista') {
      this.marcarGesto();
      this.vista.set({
        escala: gesto.vistaInicial.escala,
        x: gesto.vistaInicial.x + delta.x,
        y: gesto.vistaInicial.y + delta.y,
      });
      return;
    }
    const { escala } = this.vista();
    this.deslocamento.set({
      tipo: gesto.tipo,
      id: gesto.id,
      posicao: { x: gesto.origem.x + delta.x / escala, y: gesto.origem.y + delta.y / escala },
    });
  }

  protected aoSoltar(evento: PointerEvent): void {
    if (!this.ponteiros.delete(evento.pointerId)) return;
    this.soltar(evento);
    this.anunciarMao(this.posicaoNaArea(evento));
  }

  private soltar(evento: PointerEvent): void {
    const gesto = this.gesto;
    if (gesto.tipo === 'pinca') {
      this.gesto = { tipo: 'nenhum' };
      this.lembrarVista();
      return;
    }
    this.gesto = { tipo: 'nenhum' };
    this.arrastando.set(false);

    if (gesto.tipo === 'fio') {
      this.pontaSolta.set(null);
      // Toque no pino sem arrastar é um toque no item.
      if (!gesto.moveu) {
        this.selecionar.emit({ tipo: 'lugar', id: gesto.origemId });
        return;
      }
      const solto = this.elementoSolto(evento.clientX, evento.clientY);
      const destinoId = solto ? (this.idDo(solto, 'lugar') ?? this.idDo(solto, 'ponta')) : null;
      if (destinoId !== null && destinoId !== gesto.origemId) {
        this.ligar.emit({ origemId: gesto.origemId, destinoId, ancora: gesto.ancora });
      }
      return;
    }
    if (gesto.tipo === 'vista') {
      if (gesto.moveu) {
        this.lembrarVista();
      } else if (gesto.noFundo) {
        if (this.ligando()) this.cancelarLigacao.emit();
        else this.selecionar.emit(null);
      }
      return;
    }
    if (gesto.tipo === 'nenhum' || gesto.tipo === 'bloqueado') return;
    if (gesto.tipo === 'alca') {
      const ajuste = this.larguraEmAjuste();
      if (ajuste && gesto.moveu) this.emitirLargura(ajuste.zonaId, ajuste.largura);
      this.larguraEmAjuste.set(null);
      return;
    }

    const movido = this.deslocamento();
    // Primeiro quem grava (que passa a segurar a posição nova), depois some o ajuste local.
    if (movido && gesto.moveu) this.concluirArrasto(movido, this.posicaoNaArea(evento));
    this.deslocamento.set(null);
  }

  /** Solto numa faixa entra na linha; solto fora dela, sai; no resto, só muda de lugar. */
  private concluirArrasto(movido: Deslocamento, tela: Ponto): void {
    const lugar =
      movido.tipo === 'lugar'
        ? this.quadro().lugares.find((candidato) => candidato.id === movido.id)
        : undefined;
    if (!lugar) {
      this.emitirMovimento(movido);
      return;
    }
    const posicao = { x: Math.round(movido.posicao.x), y: Math.round(movido.posicao.y) };
    const faixa: FaixaDaLinha | null = faixaSob(
      this.linhas().faixas,
      paraMundo(this.vista(), tela),
    );
    if (faixa) {
      // Solto na própria linha volta à coluna dele.
      if (faixa.zonaId !== lugar.linhaZonaId) {
        this.soltarNaLinha.emit({ lugar, zonaId: faixa.zonaId, posicao, tela });
      }
    } else if (lugar.linhaZonaId !== null) {
      this.tirarDaLinha.emit({ lugar, posicao });
    } else {
      this.emitirMovimento(movido);
    }
  }

  protected aoTeclarNaAlca(evento: KeyboardEvent, faixa: FaixaDaLinha): void {
    const direcao = evento.key === 'ArrowLeft' ? -1 : evento.key === 'ArrowRight' ? 1 : 0;
    if (!direcao) return;
    evento.preventDefault();
    const largura = this.limitarLargura(
      faixa.largura + direcao * PASSO_LARGURA,
      faixa.larguraDasColunas,
    );
    // Encostada nas colunas, não há o que gravar.
    if (largura !== faixa.largura) this.emitirLargura(faixa.zonaId, largura);
  }

  /** Nunca menor que as colunas: o que se grava é o que se vê. */
  private limitarLargura(largura: number, colunas = 0): number {
    return Math.round(
      Math.min(
        QUADRO_ZONA_LARGURA_MAXIMA,
        Math.max(QUADRO_ZONA_LARGURA_MINIMA, colunas, largura),
      ),
    );
  }

  private emitirLargura(zonaId: number, largura: number): void {
    const zona = this.quadro().zonas.find((candidata) => candidata.id === zonaId);
    if (zona) this.redimensionarZona.emit({ zona, largura });
  }

  protected aoCancelar(evento: PointerEvent): void {
    this.ponteiros.delete(evento.pointerId);
    this.gesto = { tipo: 'nenhum' };
    this.arrastando.set(false);
    this.deslocamento.set(null);
    this.larguraEmAjuste.set(null);
    this.pontaSolta.set(null);
    this.anunciarMao(null);
  }

  protected aoRolar(evento: WheelEvent): void {
    evento.preventDefault();
    const fator = Math.exp(-evento.deltaY * (evento.ctrlKey ? 0.01 : 0.0015));
    this.marcarGesto();
    this.vista.set(ampliarNoPonto(this.vista(), this.posicaoNaArea(evento), fator));
    this.lembrarVista();
  }

  /** O foco rolaria a área (`overflow: hidden` ainda rola por programa): a vista é quem anda. */
  protected anularRolagem(): void {
    const elemento = this.area().nativeElement;
    elemento.scrollLeft = 0;
    elemento.scrollTop = 0;
  }

  /** Tab até um papel fora da tela traz o papel para o meio. */
  protected aoSairDoFoco(): void {
    this.focado.set(null);
    this.gravarTeclado();
  }

  protected aoFocar(elemento: HTMLElement, x: number, y: number): void {
    // Só o foco de teclado eleva o papel (`:focus-visible`).
    if (elemento.matches(':focus-visible')) this.focado.set(Number(elemento.dataset['lugar']));
    // O foco que vem de um toque não move nada: o papel já está sob o dedo.
    if (this.ponteiros.size > 0) return;
    const area = this.area().nativeElement.getBoundingClientRect();
    const caixa = elemento.getBoundingClientRect();
    if (area.width === 0) return;
    const fora =
      caixa.left < area.left ||
      caixa.right > area.right ||
      caixa.top < area.top ||
      caixa.top + Math.min(caixa.height, 80) > area.bottom;
    if (fora) {
      this.centralizarCaixa(x, y, elemento.offsetWidth, elemento);
      this.lembrarVista();
    }
  }

  // ── Teclado ────────────────────────────────────────────────────────────

  protected aoTeclarNoLugar(evento: KeyboardEvent, item: ItemDesenhado): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      this.gravarTeclado();
      if (this.ligando()) this.alvoDeLigacao.emit(item.lugar.id);
      else this.abrir.emit({ tipo: 'lugar', id: item.lugar.id });
      return;
    }
    // Na linha, as setas trocam o "Quando"; o item não anda solto.
    if (item.lugar.linhaZonaId !== null && evento.key.startsWith('Arrow')) {
      if (!this.editavel()) return;
      evento.preventDefault();
      const direcao = evento.key === 'ArrowLeft' ? -1 : evento.key === 'ArrowRight' ? 1 : 0;
      if (direcao) this.passarNaLinha.emit({ lugar: item.lugar, direcao });
      return;
    }
    this.aoTeclarNoMovel(evento, 'lugar', item.lugar.id, { x: item.x, y: item.y });
  }

  protected aoTeclarNaZona(evento: KeyboardEvent, item: ZonaDesenhada): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      this.gravarTeclado();
      this.abrir.emit({ tipo: 'zona', id: item.zona.id });
      return;
    }
    this.aoTeclarNoMovel(evento, 'zona', item.zona.id, { x: item.x, y: item.y });
  }

  /**
   * Enter ou Espaço no pino de um trecho (clique sem contagem). O ponteiro é do gesto: arrastar
   * cria o fio.
   */
  protected aoClicarNoTrecho(evento: MouseEvent, origemId: number, pino: PinoDeTrecho): void {
    if (evento.detail === 0) this.escolherTrecho.emit({ origemId, ancora: pino.ancora });
  }

  /** Clique seleciona; Enter ou Espaço (sem contagem de cliques) leva o foco ao inspetor. */
  protected aoClicarNaEtiqueta(evento: MouseEvent, id: number): void {
    const alvo: SelecaoDoQuadro = { tipo: 'fio', id };
    if (evento.detail === 0) this.abrir.emit(alvo);
    else this.selecionar.emit(alvo);
  }

  protected aoTeclarNoFio(evento: KeyboardEvent, id: number): void {
    if ((evento.key === 'Delete' || evento.key === 'Backspace') && this.editavel()) {
      evento.preventDefault();
      this.remover.emit({ tipo: 'fio', id });
    }
  }

  /** Grava o que as setas moveram — ao sossegar, ao perder o foco ou antes de outro gesto. */
  protected gravarTeclado(): void {
    if (!this.esperaTeclado) return;
    clearTimeout(this.esperaTeclado);
    this.esperaTeclado = null;
    const movido = this.deslocamento();
    if (movido) this.emitirMovimento(movido);
    this.deslocamento.set(null);
  }

  private aoTeclarNoMovel(
    evento: KeyboardEvent,
    tipo: Movel,
    id: number,
    atual: Ponto,
  ): void {
    if (!this.editavel()) return;
    if (evento.key === 'Delete' || evento.key === 'Backspace') {
      evento.preventDefault();
      this.gravarTeclado();
      this.remover.emit({ tipo, id });
      return;
    }
    const passo = evento.shiftKey ? PASSO_TECLADO_LONGO : PASSO_TECLADO;
    const direcao: Partial<Record<string, Ponto>> = {
      ArrowLeft: { x: -passo, y: 0 },
      ArrowRight: { x: passo, y: 0 },
      ArrowUp: { x: 0, y: -passo },
      ArrowDown: { x: 0, y: passo },
    };
    const delta = direcao[evento.key];
    if (!delta) return;
    evento.preventDefault();
    const dono = this.segurados().get(`${tipo}:${id}`);
    if (dono) {
      this.bloqueado.emit(dono.nome);
      return;
    }
    const anterior = this.deslocamento();
    const mesmo = anterior?.tipo === tipo && anterior.id === id;
    if (anterior && !mesmo) this.gravarTeclado();
    // Parte do movimento ainda não gravado: a tela pode não ter redesenhado entre duas teclas.
    const base = anterior && mesmo ? anterior.posicao : atual;
    this.deslocamento.set({ tipo, id, posicao: { x: base.x + delta.x, y: base.y + delta.y } });
    if (this.esperaTeclado) clearTimeout(this.esperaTeclado);
    this.esperaTeclado = setTimeout(() => this.gravarTeclado(), ESPERA_TECLADO_MS);
  }

  // ── Interno ────────────────────────────────────────────────────────────

  /** Item na mão de outra pessoa: seleciona, mas o arrasto só avisa. */
  private recusarArrasto(
    chave: ChaveDeMovel,
    inicio: Ponto,
    toque: boolean,
    evento: PointerEvent,
  ): boolean {
    const dono = this.editavel() ? this.segurados().get(chave) : undefined;
    if (!dono) return false;
    this.gesto = { tipo: 'bloqueado', nome: dono.nome, inicio, toque, moveu: false };
    this.capturar(evento);
    return true;
  }

  /** O que os outros veem desta mão; `privado` quando ela está num item "Só eu vejo". */
  private anunciarMao(posicao: Ponto | null): void {
    const gesto = this.gesto;
    const noMundo = posicao ? paraMundo(this.vista(), posicao) : null;
    let segura: MaoLocal['segura'] = null;
    let fio: MaoLocal['fio'] = null;
    let privado = false;
    if (gesto.tipo === 'lugar' || gesto.tipo === 'zona') {
      privado = gesto.tipo === 'lugar' && this.ehLugarPrivado(gesto.id);
      const movido = gesto.moveu ? this.deslocamento() : null;
      if (movido) {
        const { x, y } = movido.posicao;
        segura = { tipo: movido.tipo, id: movido.id, x: Math.round(x), y: Math.round(y) };
      }
    } else if (gesto.tipo === 'fio') {
      privado = this.ehLugarPrivado(gesto.origemId);
      if (gesto.moveu) fio = { origemId: gesto.origemId, bloco: gesto.ancora?.indiceBloco ?? null };
    }
    this.anunciar.emit({
      mao: noMundo ? { x: Math.round(noMundo.x), y: Math.round(noMundo.y) } : null,
      segura,
      fio,
      privado,
    });
  }

  private ehLugarPrivado(lugarId: number): boolean {
    const lugar = this.quadro().lugares.find((candidato) => candidato.id === lugarId);
    return !!lugar && ehPrivado(lugar);
  }

  private emitirMovimento(movido: Deslocamento): void {
    const posicao = { x: Math.round(movido.posicao.x), y: Math.round(movido.posicao.y) };
    if (movido.tipo === 'lugar') {
      const lugar = this.quadro().lugares.find((candidato) => candidato.id === movido.id);
      if (lugar) this.moverLugar.emit({ lugar, posicao });
    } else {
      const zona = this.quadro().zonas.find((candidata) => candidata.id === movido.id);
      if (zona) this.moverZona.emit({ zona, posicao });
    }
  }

  private observarFolhas(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.observador ??= new ResizeObserver(this.medirFolhas);
      this.observador.disconnect();
      for (const papel of this.papeis()) this.observador.observe(papel);
      for (const imagem of this.area().nativeElement.querySelectorAll('img.quadro-papel__imagem')) {
        this.observador.observe(imagem);
      }
    }
    this.medir();
  }

  private papeis(): HTMLElement[] {
    return Array.from(
      this.area().nativeElement.querySelectorAll<HTMLElement>('.quadro-mural__item[data-lugar]'),
    );
  }

  private medir(): void {
    if (this.destruido) return;
    this.alturas.set(
      new Map(this.papeis().map((papel) => [Number(papel.dataset['lugar']), papel.offsetHeight])),
    );
    this.medidas.set(
      new Map(
        this.papeisDePagina().map((papel) => {
          const folha = papel.querySelector('.quadro-papel__texto--pagina');
          const blocos = folha ? extrairBlocos(folha) : [];
          return [
            Number(papel.dataset['lugar']),
            blocos.map(({ elemento, texto }) => ({
              texto,
              topo: elemento.offsetHeight ? posicaoNoPapel(elemento, papel).y : null,
            })),
          ];
        }),
      ),
    );
    this.imagens.set(
      new Map(
        this.papeis().flatMap((papel) => {
          const imagem = papel.querySelector<HTMLImageElement>('img.quadro-papel__imagem');
          if (!imagem?.offsetWidth || !imagem.offsetHeight) return [];
          const { x, y } = posicaoNoPapel(imagem, papel);
          const caixa: QuadroCaixaDaImagem = {
            esquerda: x,
            topo: y,
            largura: imagem.offsetWidth,
            altura: imagem.offsetHeight,
          };
          return [[Number(papel.dataset['lugar']), caixa] as const];
        }),
      ),
    );
  }

  private papeisDePagina(): HTMLElement[] {
    return Array.from(
      this.area().nativeElement.querySelectorAll<HTMLElement>(
        '.quadro-mural__item--pagina[data-lugar]',
      ),
    );
  }

  private trechoSob(alvo: Element, lugarId: number): PinoDeTrecho | null {
    const indice = alvo.closest('[data-trecho]')?.getAttribute('data-trecho');
    if (indice == null) return null;
    const pinos = this.pinosDeTrecho().get(lugarId);
    return pinos?.find((pino) => pino.indice === Number(indice)) ?? null;
  }

  /** O que está sob o ponteiro ao soltar um fio, sem contar os fios, que passam por cima. */
  private elementoSolto(x: number, y: number): Element | null {
    const fios = '.quadro-mural__fios, .quadro-mural__etiqueta';
    const topo = document.elementFromPoint(x, y);
    if (!topo?.closest(fios)) return topo;
    return document.elementsFromPoint(x, y).find((item) => !item.closest(fios)) ?? null;
  }

  private idDo(alvo: Element, tipo: SelecaoDoQuadro['tipo'] | 'ponta' | 'alca'): number | null {
    const elemento = alvo.closest(`[data-${tipo}]`);
    if (!elemento || !this.area().nativeElement.contains(elemento)) return null;
    return Number(elemento.getAttribute(`data-${tipo}`));
  }

  private elemento(tipo: SelecaoDoQuadro['tipo'], id: number): HTMLElement | null {
    // O ponto na foto também leva `data-fio`: o foco do fio é o da etiqueta.
    const seletor =
      tipo === 'fio' ? `.quadro-mural__etiqueta[data-fio="${id}"]` : `[data-${tipo}="${id}"]`;
    return this.area().nativeElement.querySelector<HTMLElement>(seletor);
  }

  private posicaoNaArea(evento: MouseEvent): Ponto {
    const caixa = this.area().nativeElement.getBoundingClientRect();
    return { x: evento.clientX - caixa.left, y: evento.clientY - caixa.top };
  }

  private capturar(evento: PointerEvent): void {
    try {
      this.area().nativeElement.setPointerCapture(evento.pointerId);
    } catch {
      // O ponteiro pode já ter sido solto; o gesto termina no `pointerup` normal.
    }
  }

  private tocouDuasVezes(chave: string): boolean {
    const agora = Date.now();
    const duplo =
      this.ultimoToque?.chave === chave && agora - this.ultimoToque.instante < TOQUE_DUPLO_MS;
    this.ultimoToque = duplo ? null : { chave, instante: agora };
    return duplo;
  }

  private iniciarPinca(evento: PointerEvent): void {
    const medida = this.medirPinca();
    if (!medida) return;
    this.deslocamento.set(null);
    this.pontaSolta.set(null);
    this.arrastando.set(false);
    this.gesto = {
      tipo: 'pinca',
      distancia: medida.distancia,
      centro: medida.centro,
      vistaInicial: this.vista(),
    };
    this.capturar(evento);
  }

  private medirPinca(): { distancia: number; centro: Ponto } | null {
    const [a, b] = [...this.ponteiros.values()];
    if (!a || !b) return null;
    return {
      distancia: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }

  /** Promove a camada do mundo só durante o gesto: parada, o texto é redesenhado nítido. */
  private marcarGesto(): void {
    this.emGesto.set(true);
    if (this.esperaGesto) clearTimeout(this.esperaGesto);
    this.esperaGesto = setTimeout(() => this.emGesto.set(false), 200);
  }

  private lembrarVista(): void {
    if (this.esperaVista) clearTimeout(this.esperaVista);
    // Quadro e vista capturados agora: o mestre pode trocar de quadro antes de a espera vencer.
    const alvo = this.lembrar();
    const vista = this.vista();
    this.esperaVista = setTimeout(() => gravarVista(alvo, vista), ESPERA_VISTA_MS);
  }

  private aplicarEnquadramento(): void {
    const area = this.area().nativeElement;
    const caixas: Retangulo[] = [
      ...this.linhas().faixas.map((faixa) => ({
        x: faixa.x,
        y: faixa.y,
        largura: faixa.largura,
        altura: FAIXA_ALTURA,
      })),
      ...this.itens().map((item) => ({
        x: item.x,
        y: item.y,
        largura: item.lugar.largura,
        altura: this.elemento('lugar', item.lugar.id)?.offsetHeight || ALTURA_ESTIMADA,
      })),
      ...this.zonas().map((item) => {
        const elemento = this.elemento('zona', item.zona.id);
        return {
          x: item.x,
          y: item.y,
          largura: elemento?.offsetWidth || 200,
          altura: elemento?.offsetHeight || 40,
        };
      }),
    ];
    // A faixa de baixo é da legenda: o enquadramento não põe papel atrás dela.
    const vista = enquadrar(caixas, {
      largura: area.clientWidth,
      altura: area.clientHeight - FAIXA_DA_LEGENDA,
    });
    this.vista.set(vista ?? { x: 40, y: 40, escala: 1 });
  }

  private centralizarCaixa(
    x: number,
    y: number,
    largura: number,
    elemento: HTMLElement | null,
  ): void {
    const area = this.area().nativeElement;
    const altura = elemento?.offsetHeight || ALTURA_ESTIMADA;
    this.vista.set(
      centralizar(
        this.vista(),
        { x: x + largura / 2, y: y + Math.min(altura, 300) / 2 },
        { largura: area.clientWidth, altura: area.clientHeight },
      ),
    );
  }
}
