import { describe, expect, it } from 'vitest';
import { TipoQuadroEnum } from '../enums';
import { lerQuadroPresenca } from './quadro.presenca';

const completa = {
  quadro: TipoQuadroEnum.JOGADOR,
  cor: '#22c55e',
  mao: { x: 10.5, y: -3 },
  segura: { tipo: 'lugar', id: 4, x: 1, y: 2 },
  fio: { origemId: 7, bloco: 2 },
};

describe('lerQuadroPresenca', () => {
  it('devolve a presença bem formada sem campos a mais', () => {
    expect(lerQuadroPresenca({ ...completa, usuarioId: 99, extra: true })).toEqual(completa);
  });

  it('recusa o que não é do quadro dos jogadores ou não tem cor válida', () => {
    expect(lerQuadroPresenca({ ...completa, quadro: TipoQuadroEnum.MESTRE })).toBeNull();
    expect(lerQuadroPresenca({ ...completa, cor: 'red; background: url(x)' })).toBeNull();
    expect(lerQuadroPresenca(null)).toBeNull();
    expect(lerQuadroPresenca('oi')).toBeNull();
  });

  it('descarta a parte mal formada e aproveita o resto', () => {
    expect(
      lerQuadroPresenca({
        ...completa,
        mao: { x: Number.NaN, y: 1 },
        segura: { tipo: 'fio', id: 4, x: 1, y: 2 },
        fio: { origemId: -1 },
      }),
    ).toEqual({ ...completa, mao: null, segura: null, fio: null });
    expect(lerQuadroPresenca({ ...completa, fio: { origemId: 7, bloco: -2 } })?.fio).toEqual({
      origemId: 7,
      bloco: null,
    });
  });
});
