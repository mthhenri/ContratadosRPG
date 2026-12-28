import { describe, expect, it } from 'vitest';

import { rotuloDataResumida } from './calendario-rotulos';

describe('rotuloDataResumida (título curto da gaveta)', () => {
  it('omite o ano quando é o do hoje do jogo', () => {
    expect(rotuloDataResumida('2026-03-12', 2026)).toBe('qui, 12 mar');
  });

  it('inclui o ano quando difere do hoje do jogo ou quando não há hoje', () => {
    expect(rotuloDataResumida('2027-01-01', 2026)).toBe('sex, 1 jan 2027');
    expect(rotuloDataResumida('2026-03-12', null)).toBe('qui, 12 mar 2026');
  });

  it('devolve o próprio texto quando não é uma data', () => {
    expect(rotuloDataResumida('lixo', 2026)).toBe('lixo');
  });
});
