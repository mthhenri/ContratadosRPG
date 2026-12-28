import type { QuadroPresencaEnviarDto } from '@contratados-rpg/shared/dtos/quadro';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';

import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from '@contratados-rpg/shared/enums';

import { TempoRealService } from '../../core/services/tempo-real.service';
import { quadro } from './quadro-teste.fixtures';
import { QuadroPresencaStore } from './quadro-presenca.store';
import { QuadroStore } from './quadro.store';

describe('QuadroPresencaStore', () => {
  let tempoReal: ReturnType<typeof tempoRealFalso>;
  let ativo: ReturnType<typeof signal<TipoQuadroEnum>>;
  let atual: ReturnType<typeof signal<ReturnType<typeof quadro>>>;
  let store: QuadroPresencaStore;

  function tempoRealFalso() {
    return {
      conectado: signal(true),
      presencaQuadro$: new Subject<unknown>(),
      presencaQuadroPedida$: new Subject<unknown>(),
      campanhaIngressada$: new Subject<number>(),
      reconexao$: new Subject<void>(),
      enviarPresencaQuadro: vi.fn(),
      pedirPresencaQuadro: vi.fn(),
    };
  }

  function montar(papel = TipoCampanhaMembroPapelEnum.JOGADOR): void {
    TestBed.configureTestingModule({
      providers: [
        QuadroPresencaStore,
        { provide: TempoRealService, useValue: tempoReal },
        {
          provide: QuadroStore,
          useValue: {
            campanhaId: 7,
            ativo,
            quadro: atual,
            leitor: signal({ usuarioId: 2, papel }),
          },
        },
      ],
    });
    store = TestBed.inject(QuadroPresencaStore);
    store.definirMembros([
      { usuarioId: 2, nome: 'Ana', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] },
      { usuarioId: 3, nome: 'Bruno', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] },
    ]);
    store.iniciar();
    TestBed.tick();
  }

  const enviados = () =>
    tempoReal.enviarPresencaQuadro.mock.calls.map(([dto]) => dto as QuadroPresencaEnviarDto);
  const mao = (x: number, privado = false) => ({
    mao: { x, y: 0 },
    segura: null,
    fio: null,
    privado,
  });
  const receber = (usuarioId: number, presenca: object | null) =>
    tempoReal.presencaQuadro$.next({
      campanhaId: 7,
      conexaoId: `c${usuarioId}`,
      usuarioId,
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      presenca: presenca && {
        quadro: TipoQuadroEnum.JOGADOR,
        cor: '#22c55e',
        mao: { x: 1, y: 1 },
        segura: null,
        fio: null,
        ...presenca,
      },
    });

  beforeEach(() => {
    vi.useFakeTimers();
    tempoReal = tempoRealFalso();
    ativo = signal<TipoQuadroEnum>(TipoQuadroEnum.JOGADOR);
    atual = signal(quadro());
  });
  afterEach(() => vi.useRealTimers());

  it('ao entrar pede os presentes e se anuncia; depois, no máximo um envio por intervalo', () => {
    montar();
    expect(tempoReal.pedirPresencaQuadro).toHaveBeenCalledWith({ campanhaId: 7 });
    expect(enviados()).toHaveLength(1);

    for (let x = 1; x <= 5; x += 1) store.anunciar(mao(x));
    expect(enviados()).toHaveLength(1);
    vi.advanceTimersByTime(60);
    expect(enviados()).toHaveLength(2);
    expect(enviados()[1].presenca!.mao).toEqual({ x: 5, y: 0 });
  });

  it('a mão num item privado vai marcada para só o mestre receber', () => {
    montar();
    vi.advanceTimersByTime(60);
    store.anunciar(mao(1, true));
    vi.advanceTimersByTime(60);
    expect(enviados().at(-1)?.['apenasMestre']).toBe(true);
    expect(enviados().at(-1)?.['presenca']).not.toHaveProperty('privado');
  });

  it('o espectador recebe as mãos e nunca se anuncia', () => {
    montar(TipoCampanhaMembroPapelEnum.ESPECTADOR);
    receber(3, {});
    store.anunciar(mao(1));
    vi.advanceTimersByTime(20_000);
    expect(enviados()).toHaveLength(0);
    expect(store.maos().map((m) => m.nome)).toEqual(['Bruno']);
    expect(store.pessoas().map((p) => p.nome)).toEqual(['Bruno']);
  });

  it('no quadro do mestre não há presença: sai ao trocar e não mostra mãos', () => {
    montar(TipoCampanhaMembroPapelEnum.MESTRE);
    receber(3, {});
    ativo.set(TipoQuadroEnum.MESTRE);
    TestBed.tick();
    expect(enviados().at(-1)).toEqual({ campanhaId: 7, presenca: null });
    expect(store.maos()).toEqual([]);
    expect(store.pessoas()).toEqual([]);
  });

  it('lista você na frente e ignora outra aba da própria conta', () => {
    montar();
    receber(2, {});
    receber(3, {});
    expect(store.pessoas().map((p) => [p.nome, !!p.voce])).toEqual([
      ['Ana', true],
      ['Bruno', false],
    ]);
    expect(store.nome(2)).toBe('Você');
    expect(store.nome(99)).toBe('Alguém');
  });

  it('o item solto fica onde a mão o deixou até a gravação chegar', () => {
    montar();
    receber(3, { segura: { tipo: 'lugar', id: 1, x: 900, y: 900 } });
    expect(store.posicoes().get('lugar:1')).toEqual({ x: 900, y: 900 });
    receber(3, {});
    expect(store.posicoes().get('lugar:1')).toEqual({ x: 900, y: 900 });

    const gravado = quadro();
    atual.set({
      ...gravado,
      lugares: gravado.lugares.map((l) => (l.id === 1 ? { ...l, posicaoX: 901 } : l)),
    });
    expect(store.posicoes().has('lugar:1')).toBe(false);
  });

  it('responde a quem chega, bate sozinho e esquece quem parou de se anunciar ou sem conexão', () => {
    montar();
    vi.advanceTimersByTime(60);
    tempoReal.presencaQuadroPedida$.next({ campanhaId: 7 });
    expect(enviados()).toHaveLength(2);
    vi.advanceTimersByTime(10_000);
    expect(enviados().length).toBeGreaterThan(2);

    receber(3, {});
    vi.advanceTimersByTime(76_000);
    expect(store.maos()).toEqual([]);

    receber(3, {});
    tempoReal.conectado.set(false);
    TestBed.tick();
    expect(store.maos()).toEqual([]);
  });
});
