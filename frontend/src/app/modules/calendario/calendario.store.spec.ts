import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import type { CalendarioRecuperadoDto } from '@contratados-rpg/shared/dtos/calendario';

import { TempoRealService } from '../../core/services/tempo-real.service';
import { CalendarioService } from './calendario.service';
import { CalendarioStore } from './calendario.store';

function dados(inicioData: string, fimData: string, hojeData: string | null = '2026-03-08'): CalendarioRecuperadoDto {
  return {
    campanhaId: 9,
    hojeData,
    inicioData,
    fimData,
    eventos: [
      {
        id: 1, campanhaId: 9, usuarioAutorId: 2, titulo: 'Missão', descricao: null,
        inicioData: '2026-03-10', fimData: '2026-03-12', cor: '#aabbcc', oculto: false, editavel: true, anexos: [],
      },
    ],
    anexosDoDia: [],
    podeAlterarHoje: true,
    podeCriar: true,
  };
}

describe('CalendarioStore', () => {
  let calendarioAlterado$: Subject<{ campanhaId: number }>;
  let reconexao$: Subject<void>;
  let documentoAlterado$: Subject<{ campanhaId: number }>;
  let paginaExcluida$: Subject<{ campanhaId: number }>;
  let recuperar: ReturnType<typeof vi.fn>;
  let tempoReal: { conectar: ReturnType<typeof vi.fn>; entrarSalaCampanha: ReturnType<typeof vi.fn>; sairSalaCampanha: ReturnType<typeof vi.fn> };

  function criar() {
    calendarioAlterado$ = new Subject();
    reconexao$ = new Subject();
    documentoAlterado$ = new Subject();
    paginaExcluida$ = new Subject();
    recuperar = vi.fn((_id: number, inicio: string, fim: string) => of(dados(inicio, fim)));
    tempoReal = { conectar: vi.fn(), entrarSalaCampanha: vi.fn(), sairSalaCampanha: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        CalendarioStore,
        { provide: CalendarioService, useValue: { recuperar } },
        {
          provide: TempoRealService,
          useValue: {
            ...tempoReal,
            calendarioAlterado$: calendarioAlterado$.asObservable(),
            documentoAlterado$: documentoAlterado$.asObservable(),
            paginaEsquadraoExcluida$: paginaExcluida$.asObservable(),
            reconexao$: reconexao$.asObservable(),
          },
        },
      ],
    });
    return TestBed.inject(CalendarioStore);
  }

  it('entra na sala da campanha, lê o recorte e abre no mês do "hoje" do jogo', () => {
    const store = criar();
    store.iniciar(9);
    expect(tempoReal.conectar).toHaveBeenCalled();
    expect(tempoReal.entrarSalaCampanha).toHaveBeenCalledWith(9);
    expect(store.carregouUmaVez()).toBe(true);
    expect(store.hoje()).toBe('2026-03-08');
    expect([store.ano(), store.mes()]).toEqual([2026, 3]);
    // A última leitura é da janela de março (com os dias de borda).
    expect(recuperar).toHaveBeenLastCalledWith(9, '2026-03-01', '2026-04-04');
    expect(store.eventos()).toHaveLength(1);
  });

  it('refaz o GET quando um documento ou página muda — o anexo desbloqueia sem recarregar', () => {
    const store = criar();
    store.iniciar(9);
    const antes = recuperar.mock.calls.length;
    documentoAlterado$.next({ campanhaId: 99 });
    paginaExcluida$.next({ campanhaId: 99 });
    expect(recuperar.mock.calls.length).toBe(antes);
    documentoAlterado$.next({ campanhaId: 9 });
    expect(recuperar.mock.calls.length).toBe(antes + 1);
    paginaExcluida$.next({ campanhaId: 9 });
    expect(recuperar.mock.calls.length).toBe(antes + 2);
  });

  it('refaz o GET quando o tempo real avisa desta campanha, não de outra', () => {
    const store = criar();
    store.iniciar(9);
    const antes = recuperar.mock.calls.length;
    calendarioAlterado$.next({ campanhaId: 99 });
    expect(recuperar.mock.calls.length).toBe(antes);
    calendarioAlterado$.next({ campanhaId: 9 });
    expect(recuperar.mock.calls.length).toBe(antes + 1);
    expect(store.erro()).toBe(false);
  });

  it('ressincroniza ao reconectar', () => {
    const store = criar();
    store.iniciar(9);
    const antes = recuperar.mock.calls.length;
    reconexao$.next();
    expect(recuperar.mock.calls.length).toBe(antes + 1);
  });

  it('navega entre meses (inclusive a virada do ano) e lê a janela de cada um', () => {
    const store = criar();
    store.iniciar(9);
    store.irParaData('2026-12-15');
    expect(recuperar).toHaveBeenLastCalledWith(9, '2026-11-29', '2027-01-02');
    store.mesSeguinte();
    expect([store.ano(), store.mes()]).toEqual([2027, 1]);
    store.mesAnterior();
    store.mesAnterior();
    expect([store.ano(), store.mes()]).toEqual([2026, 11]);
  });

  it('na Agenda lê a janela em volta do "hoje"; voltar ao Mês lê o mês', () => {
    const store = criar();
    store.iniciar(9);
    store.mudarModo('AGENDA');
    expect(recuperar).toHaveBeenLastCalledWith(9, '2026-01-22', '2026-07-06');
    store.mudarModo('MES');
    expect(recuperar).toHaveBeenLastCalledWith(9, '2026-03-01', '2026-04-04');
  });

  it('abre o dia, navega ‹ › e leva o mês junto quando o dia é de outro mês', () => {
    const store = criar();
    store.iniciar(9);
    store.abrirDia('2026-03-10');
    expect(store.diaAberto()).toBe('2026-03-10');
    expect(store.eventosDoDiaAberto().map((evento) => evento.id)).toEqual([1]);
    store.navegarDia(1);
    expect(store.diaAberto()).toBe('2026-03-11');
    store.abrirDia('2026-04-02');
    expect(store.mes()).toBe(4);
    store.fecharDia();
    expect(store.diaAberto()).toBeNull();
  });

  it('"Ir para hoje" vai ao mês de hoje e abre o dia', () => {
    const store = criar();
    store.iniciar(9);
    store.irParaData('2026-07-01');
    store.irParaHoje();
    expect([store.ano(), store.mes(), store.diaAberto()]).toEqual([2026, 3, '2026-03-08']);
  });

  it('erro na primeira leitura liga o estado de erro; "tentar de novo" recupera', () => {
    const store = criar();
    recuperar.mockReturnValueOnce(throwError(() => new Error('falha')));
    store.iniciar(9);
    expect(store.erro()).toBe(true);
    expect(store.carregouUmaVez()).toBe(false);
    expect(store.carregando()).toBe(false);
    store.recarregar();
    expect(store.erro()).toBe(false);
    expect(store.carregouUmaVez()).toBe(true);
  });
});
