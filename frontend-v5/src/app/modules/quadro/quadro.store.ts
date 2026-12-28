import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  auditTime,
  Observable,
  Subject,
  catchError,
  filter,
  forkJoin,
  from,
  map,
  merge,
  of,
  switchMap,
  tap,
} from 'rxjs';

import type {
  PaginaCadernoDto,
  PaginaCadernoPrivacidadeAlteradaDto,
} from '@contratados-rpg/shared/dtos/pagina-caderno';
import type {
  QuadroCategoriaDto,
  QuadroDto,
  QuadroAncoraPontoDto,
  QuadroAncoraTrechoDto,
  QuadroFioDto,
  QuadroLugarDto,
  QuadroNotaDto,
  QuadroQuandoDto,
  QuadroZonaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAcaoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '@contratados-rpg/shared/enums';

import { TempoRealService } from '../../core/services/tempo-real.service';
import { criarEstadoColaborativoDoMarkdown } from '../../shared/ui/editor-markdown/editor-markdown-estado';
import { PaginaCadernoService } from '../pagina-caderno/pagina-caderno.service';
import {
  type LeitorDoQuadro,
  lugaresNovos,
  quadroProprio,
  tituloDoLugar,
} from './quadro-apresentacao';
import {
  aplicarCategoria,
  aplicarFio,
  aplicarItensDoMestre,
  aplicarLugar,
  aplicarNota,
  aplicarPagina,
  aplicarRemocao,
  aplicarZona,
  paginaDoQuadro,
  semPrivados,
} from './quadro-estado';
import {
  type EventoComAcao,
  type TitulosDoQuadro,
  type UltimaAcaoNoQuadro,
  descreverAcao,
  ehAcaoPrivada,
  registrarTitulos,
} from './quadro-acao';
import type { Ponto } from './quadro-geometria';
import { gravarLidasAte, lerLidasAte } from './quadro-preferencias';
import { QuadroService } from './quadro.service';

type Quadros = Partial<Record<TipoQuadroEnum, QuadroDto>>;

export interface QuadroStoreInicio {
  readonly campanhaId: number;
  readonly leitor: LeitorDoQuadro;
  /** A rota do espectador: só o quadro dos jogadores, sem nenhum privado, mesmo em prévia. */
  readonly rotaEspectador: boolean;
  /**
   * Prévia do mestre (`quadro-07`): o quadro dos jogadores como esse jogador o vê, com os privados
   * dele. Só leitura e sem aplicar eventos — qualquer mudança refaz o `GET`, que é quem recorta.
   */
  readonly previaUsuarioAlvoId?: number;
}

/** Quanto dura o "Chegou agora" sem ninguém tocar no item. */
export const DURACAO_DA_CHEGADA_MS = 30_000;

const SEM_REMOCAO = {
  lugarIds: [],
  fioIds: [],
  zonaIds: [],
  categoriaIds: [],
  notaIds: [],
  paginaIds: [],
} as const;

/**
 * Estado da tela do quadro (`quadro-02`): os quadros carregados, o tempo real e as escritas.
 * Provida pela página (`providers: [QuadroStore]`), vive e morre com ela.
 *
 * O mestre carrega os **dois** quadros: o dele e o dos jogadores, em só leitura (é também de onde
 * vem a contagem de "novas"). Os demais carregam um.
 *
 * **Tempo real:** os eventos `quadro:*` trazem o objeto e são aplicados por id; a reconexão e uma
 * mudança na Biblioteca (`documento:alterado`, que não emite evento do quadro) refazem o `GET`. Um
 * evento que chega com um `GET` em voo refaz o `GET`, para a resposta antiga não desfazê-lo.
 *
 * **Escritas:** mover, tirar e alterar são otimistas — a gravação seguinte parte do que está na
 * tela, e não do valor antigo (renomear e trocar a cor em seguida não desfaz o nome). Só a resposta
 * do pedido mais novo de cada recurso é aplicada. Criar aplica no quadro **do papel**, que é onde o
 * servidor grava, mesmo que o mestre já esteja olhando o outro. Em erro (já avisado pelo
 * interceptor) o quadro é relido.
 */
@Injectable()
export class QuadroStore {
  private readonly quadroService = inject(QuadroService);
  private readonly paginaCadernoService = inject(PaginaCadernoService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly quadros = signal<Quadros>({});
  /** Posições ainda não confirmadas pelo servidor, por lugar e por zona. */
  private readonly posicoes = signal<ReadonlyMap<string, Ponto>>(new Map());
  private readonly sequencias = new Map<string, number>();
  private readonly recarga$ = new Subject<void>();
  private emVoo = false;
  private readonly titulos: TitulosDoQuadro = new Map();
  /** O que alguém fez por último no quadro dos jogadores, desde que a tela abriu. */
  readonly ultimaAcao = signal<UltimaAcaoNoQuadro | null>(null);
  private inicio: QuadroStoreInicio | null = null;
  /** Documentos que o mestre acabou de revelar no quadro (`quadro-08`): "Chegou agora". */
  readonly chegadas = signal<ReadonlySet<number>>(new Set());
  private readonly esperasDeChegada = new Map<number, ReturnType<typeof setTimeout>>();

  readonly ativo = signal<TipoQuadroEnum>(TipoQuadroEnum.JOGADOR);
  readonly carregando = signal(true);
  readonly erro = signal(false);
  /** Até quando o mestre marcou o quadro dos jogadores como lido (ms). */
  readonly lidasAte = signal(0);

  readonly leitor = signal<LeitorDoQuadro>({
    usuarioId: 0,
    papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
  });

  /** O quadro na tela, já com os ajustes locais. */
  readonly quadro = computed<QuadroDto | null>(() => this.projetar(this.ativo()));

  /** "Só leitura": o backend diz quem escreve; a rota do espectador nunca escreve. */
  readonly editavel = computed(() => this.quadro()?.editavel ?? false);

  /** Mestre no quadro dos jogadores: ids com o selo "Nova". */
  readonly novas = computed<ReadonlySet<number>>(() => {
    if (this.leitor().papel !== TipoCampanhaMembroPapelEnum.MESTRE) return new Set();
    const jogadores = this.quadros()[TipoQuadroEnum.JOGADOR];
    return jogadores ? lugaresNovos(jogadores, this.lidasAte()) : new Set();
  });

  get campanhaId(): number {
    return this.inicio?.campanhaId ?? 0;
  }

  iniciar(inicio: QuadroStoreInicio): void {
    this.inicio = inicio;
    this.leitor.set(inicio.leitor);
    this.destroyRef.onDestroy(() => this.esperasDeChegada.forEach(clearTimeout));
    this.ativo.set(
      inicio.rotaEspectador || inicio.previaUsuarioAlvoId !== undefined
        ? TipoQuadroEnum.JOGADOR
        : quadroProprio(inicio.leitor),
    );
    this.lidasAte.set(
      lerLidasAte({
        campanhaId: inicio.campanhaId,
        quadro: TipoQuadroEnum.JOGADOR,
        usuarioId: inicio.leitor.usuarioId,
      }),
    );
    this.recarga$
      .pipe(
        switchMap(() => this.ler()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((quadros) => {
        this.emVoo = false;
        this.quadros.set(quadros);
        for (const quadro of Object.values(quadros)) registrarTitulos(this.titulos, quadro);
        this.carregando.set(false);
        this.erro.set(false);
      });
    this.ouvirTempoReal(inicio.campanhaId);
    this.recarregar();
  }

  recarregar(): void {
    this.emVoo = true;
    this.recarga$.next();
  }

  trocar(quadro: TipoQuadroEnum): void {
    this.ativo.set(quadro);
  }

  /** O quadro de um tipo, se carregado — o inspetor consulta o do mestre. */
  quadroCarregado(tipo: TipoQuadroEnum): QuadroDto | null {
    return this.quadros()[tipo] ?? null;
  }

  marcarComoLidas(agora = Date.now()): void {
    if (!this.inicio) return;
    // O relógio do servidor pode estar à frente: marca até o item mais novo que está na tela.
    const maisNovo = Math.max(
      agora,
      ...(this.quadros()[TipoQuadroEnum.JOGADOR]?.lugares ?? []).map((lugar) =>
        Date.parse(lugar.nota?.createdDate ?? lugar.createdDate),
      ),
    );
    this.lidasAte.set(maisNovo);
    gravarLidasAte(
      {
        campanhaId: this.inicio.campanhaId,
        quadro: TipoQuadroEnum.JOGADOR,
        usuarioId: this.inicio.leitor.usuarioId,
      },
      maisNovo,
    );
  }

  // ── Itens ──────────────────────────────────────────────────────────────

  criarNota(dto: {
    readonly titulo: string;
    readonly posicao: Ponto;
    readonly rotacao: number;
  }): Observable<QuadroLugarDto> {
    return this.escrever(
      this.quadroService.criarNota({
        campanhaId: this.campanhaId,
        titulo: dto.titulo,
        conteudoMarkdown: '',
        privado: false,
        posicaoX: Math.round(dto.posicao.x),
        posicaoY: Math.round(dto.posicao.y),
        rotacao: dto.rotacao,
      }),
      ({ lugar }) => this.mudarProprio((quadro) => aplicarLugar(quadro, lugar)),
    ).pipe(map(({ lugar }) => lugar));
  }

  alterarNota(dto: {
    readonly id: number;
    readonly titulo: string;
    readonly conteudoMarkdown: string;
    readonly privado: boolean;
  }): Observable<QuadroNotaDto> {
    this.mudarOndeExiste(dto.id, (nota) => ({ ...nota, ...dto }));
    return this.escrever(
      this.maisNovo(`nota:${dto.id}`, this.quadroService.alterarNota(dto)),
      ({ nota }) => this.mudarTodos((quadro) => aplicarNota(quadro, nota)),
    ).pipe(map(({ nota }) => nota));
  }

  /** "+ Página": quem decide se ela nasce compartilhada ou privada é o backend, pelo quadro. */
  criarPagina(dto: {
    readonly titulo: string;
    readonly posicao: Ponto;
  }): Observable<QuadroLugarDto> {
    return this.escrever(
      this.quadroService.criarPagina({
        campanhaId: this.campanhaId,
        titulo: dto.titulo,
        posicaoX: Math.round(dto.posicao.x),
        posicaoY: Math.round(dto.posicao.y),
      }),
      ({ lugar }) => this.mudarProprio((quadro) => aplicarLugar(quadro, lugar)),
    ).pipe(map(({ lugar }) => lugar));
  }

  /**
   * "Só eu vejo" da página. Compartilhar leva o documento Yjs montado do texto **gravado** (relido
   * agora, porque o do quadro pode estar atrás do último autosave) e a versão dele: se a página
   * mudar no meio, o servidor recusa (409). Quem chama grava antes o que estiver pendente.
   */
  alterarPrivacidadeDaPagina(id: number, privado: boolean): Observable<PaginaCadernoDto> {
    const pedido$: Observable<PaginaCadernoPrivacidadeAlteradaDto> = privado
      ? this.paginaCadernoService.alterarPrivacidade(id, { privado })
      : this.paginaCadernoService.recuperarPagina(id).pipe(
          switchMap(({ conteudoMarkdown, updatedDate }) => {
            const estado$: Observable<string | null> = conteudoMarkdown.trim()
              ? from(criarEstadoColaborativoDoMarkdown(conteudoMarkdown))
              : of(null);
            return estado$.pipe(
              switchMap((estado) =>
                this.paginaCadernoService.alterarPrivacidade(id, {
                  privado,
                  updatedDate,
                  ...(estado ? { estado } : {}),
                }),
              ),
            );
          }),
        );
    return this.escrever(pedido$, ({ pagina }) => this.refletirPagina(pagina)).pipe(
      map(({ pagina }) => pagina),
    );
  }

  /** "Prender no quadro" um item que já existe. Se já está preso, devolve o lugar. */
  prender(dto: {
    readonly tipoItem: TipoQuadroItemEnum;
    readonly itemId: number;
    readonly posicao: Ponto;
    readonly rotacao: number;
  }): Observable<QuadroLugarDto> {
    return this.escrever(
      this.quadroService.criarLugar({
        campanhaId: this.campanhaId,
        tipoItem: dto.tipoItem,
        itemId: dto.itemId,
        posicaoX: Math.round(dto.posicao.x),
        posicaoY: Math.round(dto.posicao.y),
        rotacao: dto.rotacao,
      }),
      ({ lugar }) => this.mudarProprio((quadro) => aplicarLugar(quadro, lugar)),
    ).pipe(map(({ lugar }) => lugar));
  }

  /** "Revelar no quadro": a única escrita do mestre no quadro dos jogadores (`quadro-08`). */
  revelarNoQuadro(documentoId: number): Observable<QuadroLugarDto> {
    return this.escrever(this.quadroService.revelarDocumento({ documentoId }), ({ lugar }) =>
      this.mudar(TipoQuadroEnum.JOGADOR, (quadro) => aplicarLugar(quadro, lugar)),
    ).pipe(map(({ lugar }) => lugar));
  }

  /** A primeira interação com o item encerra o destaque de chegada. */
  dispensarChegada(lugarId: number): void {
    if (!this.chegadas().has(lugarId)) return;
    clearTimeout(this.esperasDeChegada.get(lugarId));
    this.esperasDeChegada.delete(lugarId);
    this.chegadas.update((atual) => new Set([...atual].filter((id) => id !== lugarId)));
  }

  private registrarChegada(entrada: EventoComAcao): void {
    if (entrada.tipo !== 'lugar' || this.leitor().papel === TipoCampanhaMembroPapelEnum.MESTRE) return;
    const { lugar, acao } = entrada.evento;
    if (!lugar.presoPeloMestre || acao?.tipo !== QuadroAcaoEnum.PRENDEU) return;
    clearTimeout(this.esperasDeChegada.get(lugar.id));
    this.chegadas.update((atual) => new Set(atual).add(lugar.id));
    this.esperasDeChegada.set(
      lugar.id,
      setTimeout(() => this.dispensarChegada(lugar.id), DURACAO_DA_CHEGADA_MS),
    );
  }

  /** "Levar para o meu quadro": o mesmo item, no quadro do mestre. */
  levarParaMeuQuadro(lugar: QuadroLugarDto, posicao: Ponto): Observable<QuadroLugarDto> {
    return this.escrever(
      this.quadroService.criarLugarMestre({
        id: lugar.id,
        posicaoX: Math.round(posicao.x),
        posicaoY: Math.round(posicao.y),
      }),
      ({ lugar: novo }) =>
        this.mudar(TipoQuadroEnum.MESTRE, (quadro) => aplicarLugar(quadro, novo)),
    ).pipe(map(({ lugar: novo }) => novo));
  }

  /** Grava uma vez, ao soltar; até confirmar, a posição escolhida fica na tela. */
  moverLugar(id: number, posicao: Ponto): void {
    const tipo = this.ativo();
    this.moverOtimista(
      `lugar:${id}`,
      posicao,
      this.quadroService.alterarPosicaoLugar({
        id,
        posicaoX: Math.round(posicao.x),
        posicaoY: Math.round(posicao.y),
      }),
      ({ lugar }) => this.mudar(tipo, (quadro) => aplicarLugar(quadro, lugar)),
    );
  }

  /**
   * "Quando" e linha do tempo (`quadro-09`). `posicao` acompanha o item solto: é para onde ele volta
   * fora da faixa.
   */
  datar(
    id: number,
    quando: QuadroQuandoDto | null,
    linhaZonaId: number | null,
    posicao?: Ponto,
  ): void {
    const tipo = this.ativo();
    const ponto = posicao
      ? { posicaoX: Math.round(posicao.x), posicaoY: Math.round(posicao.y) }
      : {};
    this.mudar(tipo, (quadro) => ({
      ...quadro,
      lugares: quadro.lugares.map((lugar) =>
        lugar.id === id ? { ...lugar, quando, linhaZonaId, ...ponto } : lugar,
      ),
    }));
    this.escrever(
      this.maisNovo(
        `quando:${id}`,
        this.quadroService.alterarQuandoLugar({ id, quando, linhaZonaId, ...ponto }),
      ),
      ({ lugar }) => this.mudar(tipo, (quadro) => aplicarLugar(quadro, lugar)),
    ).subscribe();
  }

  categorizar(id: number, categoriaId: number | null): void {
    const tipo = this.ativo();
    this.mudar(tipo, (quadro) => ({
      ...quadro,
      lugares: quadro.lugares.map((lugar) =>
        lugar.id === id ? { ...lugar, categoriaId } : lugar,
      ),
    }));
    this.escrever(
      this.maisNovo(
        `categorizar:${id}`,
        this.quadroService.alterarCategoriaLugar({ id, categoriaId }),
      ),
      ({ lugar }) => this.mudar(tipo, (quadro) => aplicarLugar(quadro, lugar)),
    ).subscribe();
  }

  /** "Tirar do quadro": o lugar e os fios dele saem; o item nunca é apagado. */
  tirar(lugar: QuadroLugarDto): void {
    const tipo = this.ativo();
    this.mudar(tipo, (quadro) => {
      const semLugar = aplicarRemocao(quadro, { ...SEM_REMOCAO, lugarIds: [lugar.id] });
      // O que saiu do quadro em que mora passa a ser um item solto.
      if (lugar.nota) return aplicarNota(semLugar, lugar.nota);
      const moraAqui = tipo === TipoQuadroEnum.JOGADOR || !lugar.dosJogadores;
      return lugar.pagina && moraAqui ? aplicarPagina(semLugar, lugar.pagina) : semLugar;
    });
    this.escrever(this.quadroService.removerLugar(lugar.id), () => undefined).subscribe();
  }

  // ── Fios ───────────────────────────────────────────────────────────────

  criarFio(
    lugarOrigemId: number,
    lugarDestinoId: number,
    ancoraOrigem: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null = null,
  ): Observable<QuadroFioDto> {
    return this.escrever(
      this.quadroService.criarFio({
        campanhaId: this.campanhaId,
        lugarOrigemId,
        lugarDestinoId,
        ...(ancoraOrigem ? { ancoraOrigem } : {}),
      }),
      ({ fio }) => this.mudarProprio((quadro) => aplicarFio(quadro, fio)),
    ).pipe(map(({ fio }) => fio));
  }

  /** Sem `ancoraOrigem`, o ponto de onde o fio sai fica como está. */
  alterarFio(
    id: number,
    rotulo: string | null,
    duvida: boolean,
    ancoraOrigem?: QuadroAncoraPontoDto,
  ): void {
    const tipo = this.ativo();
    const ponto = ancoraOrigem ? { ancoraOrigem } : {};
    this.mudar(tipo, (quadro) => ({
      ...quadro,
      fios: quadro.fios.map((fio) => (fio.id === id ? { ...fio, rotulo, duvida, ...ponto } : fio)),
    }));
    this.escrever(
      this.maisNovo(`fio:${id}`, this.quadroService.alterarFio({ id, rotulo, duvida, ...ponto })),
      ({ fio }) => this.mudar(tipo, (quadro) => aplicarFio(quadro, fio)),
    ).subscribe();
  }

  cortarFio(id: number): void {
    this.mudar(this.ativo(), (quadro) =>
      aplicarRemocao(quadro, { ...SEM_REMOCAO, fioIds: [id] }),
    );
    this.escrever(this.quadroService.excluirFio(id), () => undefined).subscribe();
  }

  // ── Zonas ──────────────────────────────────────────────────────────────

  criarZona(
    nome: string,
    posicao: Ponto,
    tipo: TipoQuadroZonaEnum = TipoQuadroZonaEnum.REGIAO,
  ): Observable<QuadroZonaDto> {
    return this.escrever(
      this.quadroService.criarZona({
        campanhaId: this.campanhaId,
        tipo,
        nome,
        posicaoX: Math.round(posicao.x),
        posicaoY: Math.round(posicao.y),
      }),
      ({ zona }) => this.mudarProprio((quadro) => aplicarZona(quadro, zona)),
    ).pipe(map(({ zona }) => zona));
  }

  renomearZona(zona: QuadroZonaDto, nome: string): void {
    const tipo = this.ativo();
    this.mudar(tipo, (quadro) => aplicarZona(quadro, { ...zona, nome }));
    this.escrever(
      this.maisNovo(
        `zona-nome:${zona.id}`,
        this.quadroService.alterarZona({
          id: zona.id,
          nome,
          posicaoX: zona.posicaoX,
          posicaoY: zona.posicaoY,
          largura: zona.largura,
        }),
      ),
      ({ zona: nova }) => this.mudar(tipo, (quadro) => aplicarZona(quadro, nova)),
    ).subscribe();
  }

  moverZona(zona: QuadroZonaDto, posicao: Ponto): void {
    const tipo = this.ativo();
    this.moverOtimista(
      `zona:${zona.id}`,
      posicao,
      this.quadroService.alterarZona({
        id: zona.id,
        nome: zona.nome,
        posicaoX: Math.round(posicao.x),
        posicaoY: Math.round(posicao.y),
        largura: zona.largura,
      }),
      ({ zona: nova }) => this.mudar(tipo, (quadro) => aplicarZona(quadro, nova)),
    );
  }

  /** "Largura ajustável" da linha do tempo. */
  redimensionarZona(zona: QuadroZonaDto, largura: number): void {
    const tipo = this.ativo();
    this.mudar(tipo, (quadro) => aplicarZona(quadro, { ...zona, largura }));
    this.escrever(
      this.maisNovo(
        `zona-largura:${zona.id}`,
        this.quadroService.alterarZona({
          id: zona.id,
          nome: zona.nome,
          posicaoX: zona.posicaoX,
          posicaoY: zona.posicaoY,
          largura,
        }),
      ),
      ({ zona: nova }) => this.mudar(tipo, (quadro) => aplicarZona(quadro, nova)),
    ).subscribe();
  }

  excluirZona(id: number): void {
    this.mudar(this.ativo(), (quadro) =>
      aplicarRemocao(quadro, { ...SEM_REMOCAO, zonaIds: [id] }),
    );
    this.escrever(this.quadroService.excluirZona(id), () => undefined).subscribe();
  }

  // ── Categorias ─────────────────────────────────────────────────────────

  criarCategoria(
    nome: string,
    cor: TipoQuadroCategoriaCorEnum,
  ): Observable<QuadroCategoriaDto> {
    return this.escrever(
      this.quadroService.criarCategoria({ campanhaId: this.campanhaId, nome, cor }),
      ({ categoria }) => this.mudarProprio((quadro) => aplicarCategoria(quadro, categoria)),
    ).pipe(map(({ categoria }) => categoria));
  }

  alterarCategoria(id: number, nome: string, cor: TipoQuadroCategoriaCorEnum): void {
    const tipo = this.ativo();
    this.mudar(tipo, (quadro) => ({
      ...quadro,
      categorias: quadro.categorias.map((categoria) =>
        categoria.id === id ? { ...categoria, nome, cor } : categoria,
      ),
    }));
    this.escrever(
      this.maisNovo(`categoria:${id}`, this.quadroService.alterarCategoria({ id, nome, cor })),
      ({ categoria }) => this.mudar(tipo, (quadro) => aplicarCategoria(quadro, categoria)),
    ).subscribe();
  }

  excluirCategoria(id: number): void {
    this.mudar(this.ativo(), (quadro) =>
      aplicarRemocao(quadro, { ...SEM_REMOCAO, categoriaIds: [id] }),
    );
    this.escrever(this.quadroService.excluirCategoria(id), () => undefined).subscribe();
  }

  // ── Interno ────────────────────────────────────────────────────────────

  private projetar(tipo: TipoQuadroEnum): QuadroDto | null {
    const quadros = this.quadros();
    let quadro = quadros[tipo];
    if (!quadro) return null;
    if (this.inicio?.rotaEspectador) quadro = semPrivados(quadro);
    if (tipo === TipoQuadroEnum.JOGADOR) {
      quadro = aplicarItensDoMestre(quadro, quadros[TipoQuadroEnum.MESTRE] ?? null);
    }
    const posicoes = this.posicoes();
    if (posicoes.size === 0) return quadro;
    const ajustar = <T extends { id: number; posicaoX: number; posicaoY: number }>(
      prefixo: string,
      item: T,
    ): T => {
      const posicao = posicoes.get(`${prefixo}:${item.id}`);
      return posicao ? { ...item, posicaoX: posicao.x, posicaoY: posicao.y } : item;
    };
    return {
      ...quadro,
      lugares: quadro.lugares.map((lugar) => ajustar('lugar', lugar)),
      zonas: quadro.zonas.map((zona) => ajustar('zona', zona)),
    };
  }

  private ler(): Observable<Quadros> {
    const inicio = this.inicio;
    if (!inicio) return EMPTY;
    const { campanhaId } = inicio;
    let leitura: Observable<Quadros>;
    if (inicio.previaUsuarioAlvoId !== undefined) {
      leitura = this.quadroService
        .recuperarQuadroJogadoresPrevia(campanhaId, inicio.previaUsuarioAlvoId)
        .pipe(map((quadro) => ({ [TipoQuadroEnum.JOGADOR]: quadro })));
    } else if (inicio.rotaEspectador) {
      leitura = this.quadroService
        .recuperarQuadroJogadores(campanhaId)
        .pipe(map((quadro) => ({ [TipoQuadroEnum.JOGADOR]: quadro })));
    } else if (inicio.leitor.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
      leitura = forkJoin({
        [TipoQuadroEnum.MESTRE]: this.quadroService.recuperarQuadro(campanhaId),
        [TipoQuadroEnum.JOGADOR]: this.quadroService.recuperarQuadroJogadores(campanhaId),
      });
    } else {
      leitura = this.quadroService
        .recuperarQuadro(campanhaId)
        .pipe(map((quadro) => ({ [quadro.tipo]: quadro })));
    }
    return leitura.pipe(
      catchError(() => {
        this.emVoo = false;
        this.carregando.set(false);
        // Com um quadro já na tela, a falha de uma releitura não o apaga.
        this.erro.set(Object.keys(this.quadros()).length === 0);
        return EMPTY;
      }),
    );
  }

  private ouvirTempoReal(campanhaId: number): void {
    this.tempoReal.conectar();
    this.destroyRef.onDestroy(() => this.tempoReal.sairSalaCampanha(campanhaId));
    this.tempoReal.entrarSalaCampanha(campanhaId);

    const daCampanha = <T extends { campanhaId: number }>(
      eventos: Observable<T>,
    ): Observable<T> => eventos.pipe(filter((evento) => evento.campanhaId === campanhaId));
    const aplicar = <T extends { campanhaId: number; quadro: TipoQuadroEnum }>(
      eventos: Observable<T>,
      mudanca: (quadro: QuadroDto, evento: T) => QuadroDto,
      tipo?: EventoComAcao['tipo'],
    ): Observable<unknown> =>
      daCampanha(eventos).pipe(
        tap((evento) => {
          if (tipo) {
            const entrada = { tipo, evento } as unknown as EventoComAcao;
            this.registrarAcao(entrada);
            this.registrarChegada(entrada);
          }
          this.mudar(evento.quadro, (quadro) => mudanca(quadro, evento));
          if (this.emVoo) this.recarregar();
        }),
      );

    if (this.inicio?.previaUsuarioAlvoId !== undefined) {
      // Prévia: o recorte do jogador-alvo é do servidor; evento de qualquer quadro só refaz o `GET`.
      merge(
        daCampanha(this.tempoReal.quadroLugarAlterado$),
        daCampanha(this.tempoReal.quadroItemAlterado$),
        daCampanha(this.tempoReal.quadroFioAlterado$),
        daCampanha(this.tempoReal.quadroZonaAlterada$),
        daCampanha(this.tempoReal.quadroCategoriaAlterada$),
        daCampanha(this.tempoReal.quadroRemovido$),
        this.tempoReal.reconexao$,
        daCampanha(this.tempoReal.documentoAlterado$),
        daCampanha(this.tempoReal.campanhaAcessoAlterado$),
      )
        .pipe(auditTime(300), takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.recarregar());
      return;
    }

    merge(
      aplicar(
        this.tempoReal.quadroLugarAlterado$,
        (quadro, e) => aplicarLugar(quadro, e.lugar),
        'lugar',
      ),
      aplicar(
        this.tempoReal.quadroItemAlterado$,
        (quadro, e) => {
          if (e.nota) return aplicarNota(quadro, e.nota);
          return e.pagina ? aplicarPagina(quadro, e.pagina) : quadro;
        },
        'item',
      ),
      aplicar(this.tempoReal.quadroFioAlterado$, (quadro, e) => aplicarFio(quadro, e.fio), 'fio'),
      aplicar(this.tempoReal.quadroZonaAlterada$, (quadro, e) => aplicarZona(quadro, e.zona), 'zona'),
      aplicar(this.tempoReal.quadroCategoriaAlterada$, (quadro, e) =>
        aplicarCategoria(quadro, e.categoria),
      ),
      aplicar(this.tempoReal.quadroRemovido$, (quadro, e) => aplicarRemocao(quadro, e), 'removido'),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();

    merge(
      this.tempoReal.reconexao$,
      daCampanha(this.tempoReal.documentoAlterado$),
      daCampanha(this.tempoReal.campanhaAcessoAlterado$),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.recarregar());
  }

  private registrarAcao(entrada: EventoComAcao): void {
    if (entrada.evento.quadro !== TipoQuadroEnum.JOGADOR) return;
    const quadro = this.quadros()[TipoQuadroEnum.JOGADOR];
    // Na rota do espectador (a prévia do mestre recebe os privados) nada "Só eu vejo" é narrado.
    const rotaEspectador = this.inicio?.rotaEspectador === true;
    if (rotaEspectador && ehAcaoPrivada(entrada, quadro)) return;
    if (quadro) registrarTitulos(this.titulos, rotaEspectador ? semPrivados(quadro) : quadro);
    const acao = descreverAcao(entrada, this.titulos);
    if (entrada.tipo === 'lugar') {
      this.titulos.set(`lugar:${entrada.evento.lugar.id}`, tituloDoLugar(entrada.evento.lugar));
    }
    if (acao) this.ultimaAcao.set(acao);
  }

  private mudar(tipo: TipoQuadroEnum, mudanca: (quadro: QuadroDto) => QuadroDto): void {
    this.quadros.update((quadros) => {
      const atual = quadros[tipo];
      return atual ? { ...quadros, [tipo]: mudanca(atual) } : quadros;
    });
  }

  private mudarTodos(mudanca: (quadro: QuadroDto) => QuadroDto): void {
    for (const tipo of Object.values(TipoQuadroEnum)) this.mudar(tipo, mudanca);
  }

  /** O quadro em que o papel escreve — onde o servidor grava o que se cria. */
  private mudarProprio(mudanca: (quadro: QuadroDto) => QuadroDto): void {
    this.mudar(quadroProprio(this.leitor()), mudanca);
  }

  /** Muda uma nota só onde ela já aparece (num lugar ou entre as soltas). */
  private mudarOndeExiste(
    notaId: number,
    mudanca: (nota: QuadroNotaDto) => QuadroNotaDto,
  ): void {
    this.mudarTodos((quadro) => {
      const atual =
        quadro.lugares.find((lugar) => lugar.nota?.id === notaId)?.nota ??
        quadro.notasSoltas.find((nota) => nota.id === notaId);
      return atual ? aplicarNota(quadro, mudanca(atual)) : quadro;
    });
  }

  /** A resposta do Caderno aplicada onde a página já aparece; o evento do quadro confirma. */
  private refletirPagina(alterada: PaginaCadernoDto): void {
    this.mudarTodos((quadro) => {
      const atual = paginaDoQuadro(quadro, alterada.id);
      return atual
        ? aplicarPagina(quadro, {
            ...atual,
            tipo: alterada.tipo,
            privado: alterada.tipo === TipoPaginaCadernoEnum.PRIVADA,
            usuarioAutorId: alterada.usuarioAutorId,
            autorNome: alterada.autorNome,
            titulo: alterada.titulo,
            conteudoMarkdown: alterada.conteudoMarkdown,
            updatedDate: alterada.updatedDate,
          })
        : quadro;
    });
  }

  /** Só deixa passar a resposta do pedido mais novo do recurso: a antiga não desfaz a nova. */
  private maisNovo<T>(chave: string, pedido: Observable<T>): Observable<T> {
    const sequencia = (this.sequencias.get(chave) ?? 0) + 1;
    this.sequencias.set(chave, sequencia);
    return pedido.pipe(filter(() => this.sequencias.get(chave) === sequencia));
  }

  /** Executa a escrita e aplica a resposta; em erro, relê o quadro. */
  private escrever<T>(
    pedido: Observable<T>,
    aplicarResposta: (resposta: T) => void,
  ): Observable<T> {
    return pedido.pipe(
      tap((resposta) => {
        aplicarResposta(resposta);
        if (this.emVoo) this.recarregar();
      }),
      catchError(() => {
        this.recarregar();
        return EMPTY;
      }),
    );
  }

  private moverOtimista<T>(
    chave: string,
    posicao: Ponto,
    pedido: Observable<T>,
    aplicarResposta: (resposta: T) => void,
  ): void {
    const sequencia = (this.sequencias.get(chave) ?? 0) + 1;
    this.sequencias.set(chave, sequencia);
    this.posicoes.update((atuais) => new Map(atuais).set(chave, posicao));
    const concluir = (): void => {
      // Um movimento mais novo do mesmo papel manda: a resposta antiga não o desfaz.
      if (this.sequencias.get(chave) !== sequencia) return;
      this.posicoes.update((atuais) => {
        const proximas = new Map(atuais);
        proximas.delete(chave);
        return proximas;
      });
    };
    pedido.subscribe({
      next: (resposta) => {
        aplicarResposta(resposta);
        concluir();
        if (this.emVoo) this.recarregar();
      },
      error: () => {
        concluir();
        this.recarregar();
      },
    });
  }
}
