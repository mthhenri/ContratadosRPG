import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import type { QuadroDto } from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
} from '@contratados-rpg/shared/enums';

import { TempoRealService } from '../../core/services/tempo-real.service';
import { PaginaCadernoService } from '../pagina-caderno/pagina-caderno.service';
import { fio, lugarNota, lugarPagina, nota, pagina, quadro } from './quadro-teste.fixtures';
import { QuadroService } from './quadro.service';
import { QuadroStore } from './quadro.store';

const doMestre = (): QuadroDto =>
  quadro({ tipo: TipoQuadroEnum.MESTRE, lugares: [], fios: [], zonas: [], categorias: [] });

function tempoRealFalso() {
  return {
    conectar: vi.fn(),
    entrarSalaCampanha: vi.fn(),
    sairSalaCampanha: vi.fn(),
    quadroLugarAlterado$: new Subject<unknown>(),
    quadroItemAlterado$: new Subject<unknown>(),
    quadroFioAlterado$: new Subject<unknown>(),
    quadroZonaAlterada$: new Subject<unknown>(),
    quadroCategoriaAlterada$: new Subject<unknown>(),
    quadroRemovido$: new Subject<unknown>(),
    documentoAlterado$: new Subject<unknown>(),
    campanhaAcessoAlterado$: new Subject<unknown>(),
    reconexao$: new Subject<void>(),
  };
}

describe('QuadroStore', () => {
  let tempoReal: ReturnType<typeof tempoRealFalso>;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let caderno: Record<string, ReturnType<typeof vi.fn>>;
  let store: QuadroStore;

  function montar(papel: TipoCampanhaMembroPapelEnum, rotaEspectador = false): void {
    TestBed.configureTestingModule({
      providers: [
        QuadroStore,
        { provide: TempoRealService, useValue: tempoReal },
        { provide: QuadroService, useValue: api },
        { provide: PaginaCadernoService, useValue: caderno },
      ],
    });
    store = TestBed.inject(QuadroStore);
    store.iniciar({ campanhaId: 7, leitor: { usuarioId: 2, papel }, rotaEspectador });
  }

  beforeEach(() => {
    localStorage.clear();
    tempoReal = tempoRealFalso();
    caderno = {
      recuperarPagina: vi.fn(() => of({ conteudoMarkdown: '', updatedDate: 'versao-gravada' })),
      alterarPrivacidade: vi.fn(() => new Subject()),
    };
    api = {
      recuperarQuadro: vi.fn(() => of(quadro())),
      recuperarQuadroJogadores: vi.fn(() => of(quadro({ editavel: false }))),
      alterarPosicaoLugar: vi.fn(),
      removerLugar: vi.fn(() => of(undefined)),
    };
  });

  it('guarda a última ação do quadro dos jogadores para a linha "No quadro"', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    tempoReal.quadroRemovido$.next({
      campanhaId: 7,
      quadro: TipoQuadroEnum.JOGADOR,
      lugarIds: [1],
      fioIds: [],
      zonaIds: [],
      categoriaIds: [],
      notaIds: [],
      paginaIds: [],
      acao: { usuarioId: 3, tipo: 'TIROU' },
    });
    expect(store.ultimaAcao()).toEqual({ usuarioId: 3, texto: 'tirou “Nota 1001” do quadro' });
  });

  describe('"Chegou agora" (quadro-08)', () => {
    const chegar = (presoPeloMestre: boolean, tipo = 'PRENDEU') =>
      tempoReal.quadroLugarAlterado$.next({
        campanhaId: 7,
        quadro: TipoQuadroEnum.JOGADOR,
        lugar: { ...lugarNota(3), presoPeloMestre },
        acao: { usuarioId: 1, tipo },
      });

    afterEach(() => vi.useRealTimers());

    it('marca o que o mestre prendeu e some em 30 s ou na primeira interação', () => {
      vi.useFakeTimers();
      montar(TipoCampanhaMembroPapelEnum.JOGADOR);
      chegar(true);
      expect([...store.chegadas()]).toEqual([3]);
      vi.advanceTimersByTime(30_000);
      expect(store.chegadas().size).toBe(0);
      chegar(true);
      store.dispensarChegada(3);
      expect(store.chegadas().size).toBe(0);
    });

    it('não marca o que um jogador prendeu, nem o mero movimento, nem para o mestre', () => {
      montar(TipoCampanhaMembroPapelEnum.JOGADOR);
      chegar(false);
      chegar(true, 'MOVEU');
      expect(store.chegadas().size).toBe(0);
    });

    it('o mestre não vê o destaque do que ele mesmo prendeu', () => {
      api['recuperarQuadro'] = vi.fn(() => of(doMestre()));
      montar(TipoCampanhaMembroPapelEnum.MESTRE);
      chegar(true);
      expect(store.chegadas().size).toBe(0);
    });
  });

  describe('linha do tempo (quadro-09)', () => {
    it('datar muda na hora e grava; excluir a linha solta os itens, que mantêm o "Quando"', () => {
      api['alterarQuandoLugar'] = vi.fn(() => new Subject());
      api['excluirZona'] = vi.fn(() => of(undefined));
      montar(TipoCampanhaMembroPapelEnum.JOGADOR);
      const quando = { data: '2026-02-06', hora: '03:17' };
      store.datar(1, quando, 31, { x: 10.4, y: 20 });
      expect(api['alterarQuandoLugar']).toHaveBeenCalledWith({
        id: 1,
        quando,
        linhaZonaId: 31,
        posicaoX: 10,
        posicaoY: 20,
      });
      const item = () => store.quadro()!.lugares.find((lugar) => lugar.id === 1)!;
      expect(item().linhaZonaId).toBe(31);
      store.excluirZona(31);
      expect(item().linhaZonaId).toBeNull();
      expect(item().quando).toEqual(quando);
    });
  });

  it('o jogador lê o quadro dele e entra na sala da campanha', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    expect(tempoReal.entrarSalaCampanha).toHaveBeenCalledWith(7);
    expect(api['recuperarQuadro']).toHaveBeenCalledTimes(1);
    expect(api['recuperarQuadroJogadores']).not.toHaveBeenCalled();
    expect(store.quadro()?.lugares.length).toBe(2);
    expect(store.editavel()).toBe(true);
  });

  it('o mestre lê os dois e conta as novas do quadro dos jogadores', () => {
    api['recuperarQuadro'] = vi.fn(() => of(doMestre()));
    montar(TipoCampanhaMembroPapelEnum.MESTRE);
    expect(store.quadro()?.tipo).toBe(TipoQuadroEnum.MESTRE);
    expect(store.novas().size).toBe(2);
    store.trocar(TipoQuadroEnum.JOGADOR);
    expect(store.editavel()).toBe(false);
    store.marcarComoLidas();
    expect(store.novas().size).toBe(0);
  });

  it('a rota do espectador nunca mostra privado', () => {
    api['recuperarQuadroJogadores'] = vi.fn(() =>
      of(quadro({ lugares: [lugarNota(1, {}, { privado: true }), lugarNota(2)] })),
    );
    montar(TipoCampanhaMembroPapelEnum.ESPECTADOR, true);
    expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([2]);
    tempoReal.quadroLugarAlterado$.next({
      campanhaId: 7,
      quadro: TipoQuadroEnum.JOGADOR,
      lugar: lugarNota(3, {}, { privado: true }),
    });
    expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([2]);
  });

  it('aplica os eventos da própria campanha e ignora os de outra', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    const evento = { quadro: TipoQuadroEnum.JOGADOR, lugar: lugarNota(3) };
    tempoReal.quadroLugarAlterado$.next({ campanhaId: 99, ...evento });
    expect(store.quadro()?.lugares.length).toBe(2);
    tempoReal.quadroLugarAlterado$.next({ campanhaId: 7, ...evento });
    expect(store.quadro()?.lugares.length).toBe(3);
    tempoReal.quadroItemAlterado$.next({
      campanhaId: 7,
      quadro: TipoQuadroEnum.JOGADOR,
      nota: nota(1001, { titulo: 'Novo' }),
      pagina: null,
    });
    expect(store.quadro()?.lugares[0].nota?.titulo).toBe('Novo');
    tempoReal.quadroRemovido$.next({
      campanhaId: 7,
      quadro: TipoQuadroEnum.JOGADOR,
      lugarIds: [3],
      fioIds: [],
      zonaIds: [],
      categoriaIds: [],
      notaIds: [],
      paginaIds: [],
    });
    expect(store.quadro()?.lugares.length).toBe(2);
  });

  it('refaz o GET na reconexão e quando a Biblioteca da campanha muda', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    tempoReal.reconexao$.next();
    tempoReal.documentoAlterado$.next({ campanhaId: 7 });
    tempoReal.documentoAlterado$.next({ campanhaId: 99 });
    expect(api['recuperarQuadro']).toHaveBeenCalledTimes(3);
  });

  it('um evento com o GET em voo refaz o GET', () => {
    const resposta = new Subject<QuadroDto>();
    api['recuperarQuadro'] = vi.fn(() => resposta);
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    tempoReal.quadroLugarAlterado$.next({
      campanhaId: 7,
      quadro: TipoQuadroEnum.JOGADOR,
      lugar: lugarNota(3),
    });
    expect(api['recuperarQuadro']).toHaveBeenCalledTimes(2);
  });

  it('mover é otimista; a resposta antiga não desfaz o movimento mais novo', () => {
    const primeira = new Subject<{ lugar: ReturnType<typeof lugarNota> }>();
    const segunda = new Subject<{ lugar: ReturnType<typeof lugarNota> }>();
    api['alterarPosicaoLugar'] = vi
      .fn()
      .mockReturnValueOnce(primeira)
      .mockReturnValueOnce(segunda);
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    const x = () => store.quadro()!.lugares[0].posicaoX;
    store.moverLugar(1, { x: 500.4, y: 10 });
    store.moverLugar(1, { x: 900, y: 10 });
    expect(x()).toBe(900);
    primeira.next({ lugar: lugarNota(1, { posicaoX: 500 }) });
    expect(x()).toBe(900);
    segunda.next({ lugar: lugarNota(1, { posicaoX: 900 }) });
    expect(x()).toBe(900);
    expect(api['alterarPosicaoLugar']).toHaveBeenNthCalledWith(1, {
      id: 1,
      posicaoX: 500,
      posicaoY: 10,
    });
  });

  it('em erro, desfaz o ajuste local e relê o quadro', () => {
    api['alterarPosicaoLugar'] = vi.fn(() => throwError(() => new Error('recusado')));
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.moverLugar(1, { x: 900, y: 10 });
    expect(store.quadro()!.lugares[0].posicaoX).toBe(100);
    expect(api['recuperarQuadro']).toHaveBeenCalledTimes(2);
  });

  it('criar aplica no quadro do papel, mesmo que o mestre já olhe o outro', () => {
    const resposta = new Subject<{ lugar: ReturnType<typeof lugarNota> }>();
    api['recuperarQuadro'] = vi.fn(() => of(doMestre()));
    api['criarNota'] = vi.fn(() => resposta);
    montar(TipoCampanhaMembroPapelEnum.MESTRE);
    store.criarNota({ titulo: 't', posicao: { x: 0, y: 0 }, rotacao: 0 }).subscribe();
    store.trocar(TipoQuadroEnum.JOGADOR);
    resposta.next({ lugar: lugarNota(9) });
    expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([1, 2]);
    store.trocar(TipoQuadroEnum.MESTRE);
    expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([9]);
  });

  it('trocar a cor logo depois de renomear parte do nome novo', () => {
    api['alterarCategoria'] = vi.fn(() => new Subject());
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.alterarCategoria(20, 'Provas', TipoQuadroCategoriaCorEnum.AMARELO);
    expect(store.quadro()?.categorias[0].nome).toBe('Provas');
  });

  it('a resposta de um pedido antigo não desfaz o mais novo', () => {
    const primeira = new Subject<unknown>();
    const segunda = new Subject<unknown>();
    api['alterarFio'] = vi.fn().mockReturnValueOnce(primeira).mockReturnValueOnce(segunda);
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.alterarFio(10, 'um', false);
    store.alterarFio(10, 'dois', true);
    segunda.next({ fio: fio(10, 1, 2, { rotulo: 'dois', duvida: true }) });
    primeira.next({ fio: fio(10, 1, 2, { rotulo: 'um' }) });
    expect(store.quadro()?.fios[0]).toMatchObject({ rotulo: 'dois', duvida: true });
  });

  it('alterar o fio só manda o ponto quando ele muda, e o mostra na hora', () => {
    api['alterarFio'] = vi.fn(() => new Subject());
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    const ancoraOrigem = {
      tipo: QuadroAncoraTipoEnum.PONTO as const,
      x: 0.3,
      y: 0.6,
      rotulo: 'porta',
    };
    store.alterarFio(10, null, false, ancoraOrigem);
    expect(store.quadro()?.fios[0].ancoraOrigem).toEqual(ancoraOrigem);
    expect(api['alterarFio']).toHaveBeenLastCalledWith({
      id: 10,
      rotulo: null,
      duvida: false,
      ancoraOrigem,
    });
    store.alterarFio(10, 'novo', true);
    expect(store.quadro()?.fios[0].ancoraOrigem).toEqual(ancoraOrigem);
    expect(api['alterarFio']).toHaveBeenLastCalledWith({ id: 10, rotulo: 'novo', duvida: true });
  });

  it('alterar uma nota aparece na hora, só onde ela está', () => {
    api['alterarNota'] = vi.fn(() => new Subject());
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store
      .alterarNota({ id: 1001, titulo: 'Na hora', conteudoMarkdown: '', privado: false })
      .subscribe();
    expect(store.quadro()?.lugares[0].nota?.titulo).toBe('Na hora');
    expect(store.quadro()?.notasSoltas).toEqual([]);
  });

  it('tirar uma nota a põe entre as soltas, sem apagá-la', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.tirar(store.quadro()!.lugares[0]);
    expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([2]);
    expect(store.quadro()?.fios).toEqual([]);
    expect(store.quadro()?.notasSoltas.map((item) => item.id)).toEqual([1001]);
    expect(api['removerLugar']).toHaveBeenCalledWith(1);
  });

  it('a primeira carga que falha é erro; uma releitura que falha mantém o quadro', () => {
    api['recuperarQuadro'] = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('fora')))
      .mockReturnValueOnce(of(quadro()))
      .mockReturnValue(throwError(() => new Error('fora')));
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    expect(store.erro()).toBe(true);
    store.recarregar();
    expect(store.erro()).toBe(false);
    store.recarregar();
    expect(store.erro()).toBe(false);
    expect(store.quadro()).not.toBeNull();
  });

  it('página: o evento a põe entre as soltas, o lugar a prende e a remoção a apaga', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    const base = { campanhaId: 7, quadro: TipoQuadroEnum.JOGADOR };
    tempoReal.quadroItemAlterado$.next({ ...base, nota: null, pagina: pagina(500) });
    expect(store.quadro()?.paginasSoltas.map((item) => item.id)).toEqual([500]);
    tempoReal.quadroLugarAlterado$.next({ ...base, lugar: lugarPagina(3, 500) });
    expect(store.quadro()?.paginasSoltas).toEqual([]);
    tempoReal.quadroItemAlterado$.next({
      ...base,
      nota: null,
      pagina: pagina(500, { titulo: 'Outro' }),
    });
    expect(store.quadro()?.lugares.at(-1)?.pagina?.titulo).toBe('Outro');
    tempoReal.quadroItemAlterado$.next({ ...base, nota: null, pagina: pagina(501) });
    tempoReal.quadroRemovido$.next({
      ...base,
      lugarIds: [3],
      fioIds: [],
      zonaIds: [],
      categoriaIds: [],
      notaIds: [],
      paginaIds: [501],
    });
    expect(store.quadro()?.lugares.length).toBe(2);
    expect(store.quadro()?.paginasSoltas).toEqual([]);
  });

  it('tirar uma página a põe entre as soltas', () => {
    api['recuperarQuadro'] = vi.fn(() => of(quadro({ lugares: [lugarPagina(1, 500)], fios: [] })));
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.tirar(store.quadro()!.lugares[0]);
    expect(store.quadro()?.paginasSoltas.map((item) => item.id)).toEqual([500]);
  });

  it('"+ Página" cria no ponto e aplica o lugar', () => {
    api['criarPagina'] = vi.fn(() => of({ lugar: lugarPagina(9, 500) }));
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.criarPagina({ titulo: 'Nova página', posicao: { x: 10.6, y: 2 } }).subscribe();
    expect(api['criarPagina']).toHaveBeenCalledWith({
      campanhaId: 7,
      titulo: 'Nova página',
      posicaoX: 11,
      posicaoY: 2,
    });
    expect(store.quadro()?.lugares.length).toBe(3);
  });

  it('privatizar não relê a página; compartilhar envia a versão gravada', () => {
    montar(TipoCampanhaMembroPapelEnum.JOGADOR);
    store.alterarPrivacidadeDaPagina(500, true).subscribe();
    expect(caderno['recuperarPagina']).not.toHaveBeenCalled();
    expect(caderno['alterarPrivacidade']).toHaveBeenLastCalledWith(500, { privado: true });
    store.alterarPrivacidadeDaPagina(500, false).subscribe();
    expect(caderno['alterarPrivacidade']).toHaveBeenLastCalledWith(500, {
      privado: false,
      updatedDate: 'versao-gravada',
    });
  });

  describe('prévia do mestre (quadro-07)', () => {
    const ALVO = 5;
    const dosPrivadosDoAlvo = () =>
      quadro({
        editavel: false,
        lugares: [lugarNota(1, {}, { privado: true }), lugarNota(2)],
      });

    function montarPrevia(): void {
      api['recuperarQuadroJogadoresPrevia'] = vi.fn(() => of(dosPrivadosDoAlvo()));
      TestBed.configureTestingModule({
        providers: [
          QuadroStore,
          { provide: TempoRealService, useValue: tempoReal },
          { provide: QuadroService, useValue: api },
          { provide: PaginaCadernoService, useValue: caderno },
        ],
      });
      store = TestBed.inject(QuadroStore);
      store.iniciar({
        campanhaId: 7,
        leitor: { usuarioId: 1, papel: TipoCampanhaMembroPapelEnum.ESPECTADOR },
        rotaEspectador: false,
        previaUsuarioAlvoId: ALVO,
      });
    }

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('lê só o endpoint de prévia do alvo, abre no quadro dos jogadores e é só leitura', () => {
      montarPrevia();
      expect(api['recuperarQuadroJogadoresPrevia']).toHaveBeenCalledWith(7, ALVO);
      expect(api['recuperarQuadroJogadores']).not.toHaveBeenCalled();
      expect(api['recuperarQuadro']).not.toHaveBeenCalled();
      expect(store.ativo()).toBe(TipoQuadroEnum.JOGADOR);
      expect(store.editavel()).toBe(false);
      // O recorte (inclusive os privados do alvo) é do servidor: a prévia não reaplica filtro.
      expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([1, 2]);
    });

    it('evento de quadro não é aplicado: só refaz o GET, uma vez (auditTime 300)', () => {
      montarPrevia();
      expect(api['recuperarQuadroJogadoresPrevia']).toHaveBeenCalledTimes(1);
      tempoReal.quadroLugarAlterado$.next({
        campanhaId: 7,
        quadro: TipoQuadroEnum.JOGADOR,
        lugar: lugarNota(3, {}, { privado: true }),
      });
      tempoReal.quadroFioAlterado$.next({ campanhaId: 7, quadro: TipoQuadroEnum.JOGADOR, fio: { id: 1 } });
      // Sem aplicar o evento: o lugar do evento não entra antes da releitura.
      expect(store.quadro()?.lugares.map((lugar) => lugar.id)).toEqual([1, 2]);
      expect(api['recuperarQuadroJogadoresPrevia']).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(300);
      expect(api['recuperarQuadroJogadoresPrevia']).toHaveBeenCalledTimes(2);
      vi.advanceTimersByTime(1000);
      expect(api['recuperarQuadroJogadoresPrevia']).toHaveBeenCalledTimes(2);
    });

    it('cada fonte de mudança da campanha refaz o GET; as de outra campanha não', () => {
      montarPrevia();
      const refeitos = () => api['recuperarQuadroJogadoresPrevia'].mock.calls.length;
      const fontes: Subject<unknown>[] = [
        tempoReal.quadroItemAlterado$,
        tempoReal.quadroZonaAlterada$,
        tempoReal.quadroCategoriaAlterada$,
        tempoReal.quadroRemovido$,
        tempoReal.documentoAlterado$,
        tempoReal.campanhaAcessoAlterado$,
      ];
      for (const fonte of fontes) {
        const antes = refeitos();
        fonte.next({ campanhaId: 99 });
        vi.advanceTimersByTime(400);
        expect(refeitos()).toBe(antes);
        fonte.next({ campanhaId: 7 });
        vi.advanceTimersByTime(400);
        expect(refeitos()).toBe(antes + 1);
      }
      const antes = refeitos();
      tempoReal.reconexao$.next();
      vi.advanceTimersByTime(400);
      expect(refeitos()).toBe(antes + 1);
    });
  });
});
