import { TipoQuadroEnum } from '@contratados-rpg/shared/enums';

import { chaveNavegador } from "../../core/navegador/chave-navegador";
import {
  gravarLegendaRecolhida,
  gravarLidasAte,
  gravarSugestaoDispensada,
  gravarVista,
  lerLegendaRecolhida,
  lerLidasAte,
  lerSugestaoDispensada,
  lerVista,
} from './quadro-preferencias';

const jogadores = { campanhaId: 7, quadro: TipoQuadroEnum.JOGADOR, usuarioId: 2 };
const mestre = { ...jogadores, quadro: TipoQuadroEnum.MESTRE };

describe('quadro-preferencias', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('lembra a vista por quadro', () => {
    gravarVista(jogadores, { x: 1, y: 2, escala: 0.5 });
    expect(lerVista(jogadores)).toEqual({ x: 1, y: 2, escala: 0.5 });
    expect(lerVista(mestre)).toBeNull();
  });

  it('descarta vista corrompida ou fora da faixa', () => {
    gravarVista(jogadores, { x: 1, y: 2, escala: 50 });
    expect(lerVista(jogadores)).toBeNull();
    localStorage.setItem(chaveNavegador('quadro:vista:2:7:JOGADOR'), '{lixo');
    expect(lerVista(jogadores)).toBeNull();
    localStorage.setItem(chaveNavegador('quadro:vista:2:7:JOGADOR'), '{"x":"a"}');
    expect(lerVista(jogadores)).toBeNull();
  });

  it('lembra legenda, sugestão dispensada e lidas', () => {
    expect(lerLegendaRecolhida(jogadores)).toBeNull();
    gravarLegendaRecolhida(jogadores, true);
    expect(lerLegendaRecolhida(jogadores)).toBe(true);
    expect(lerSugestaoDispensada(jogadores)).toBe(false);
    gravarSugestaoDispensada(jogadores);
    expect(lerSugestaoDispensada(jogadores)).toBe(true);
    expect(lerLidasAte(jogadores)).toBe(0);
    gravarLidasAte(jogadores, 123);
    expect(lerLidasAte(jogadores)).toBe(123);
  });

  it('sem armazenamento, nada quebra', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cheio');
    });
    expect(() => gravarVista(jogadores, { x: 0, y: 0, escala: 1 })).not.toThrow();
    expect(lerVista(jogadores)).toBeNull();
    expect(lerLidasAte(jogadores)).toBe(0);
  });
});
