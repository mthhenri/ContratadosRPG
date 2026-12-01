import { describe, expect, it } from 'vitest';
import {
  compararQuadroQuando,
  formatarQuadroQuando,
  quadroDataEmDias,
  quadroHoraEmMinutos,
  validarQuadroQuando,
} from './quadro.quando';

describe('quando do quadro (quadro-09)', () => {
  it('aceita data com ou sem ano, hora, ou as duas', () => {
    expect(validarQuadroQuando({ data: null, hora: '00:00' })).toBe(true);
    expect(validarQuadroQuando({ data: '2028-02-29', hora: '23:59' })).toBe(true);
    expect(validarQuadroQuando({ data: '--02-29', hora: null })).toBe(true);
    expect(validarQuadroQuando({ data: '--02-06', hora: '12:00' })).toBe(true);
    for (const invalido of [
      { data: '2027-02-29', hora: '10:00' },
      { data: '2026-13-01', hora: '10:00' },
      { data: '2026-04-31', hora: '10:00' },
      { data: '0000-01-01', hora: '10:00' },
      { data: '06/02/2026', hora: '10:00' },
      { data: '--02-30', hora: null },
      { data: null, hora: null },
      { data: null, hora: '24:00' },
      { data: null, hora: '3:17' },
      { hora: '10:00' },
      null,
    ]) {
      expect(validarQuadroQuando(invalido)).toBe(false);
    }
  });

  it('ordena sem data antes das datas, conta dias entre elas e formata', () => {
    const lista = [
      { data: '2027-01-01', hora: '00:00' },
      { data: '2026-12-31', hora: '22:40' },
      { data: null, hora: '23:00' },
      { data: '--02-06', hora: null },
    ].sort(compararQuadroQuando);
    expect(lista.map(formatarQuadroQuando)).toEqual([
      '23:00',
      '06/02',
      '31/12/2026 · 22:40',
      '01/01/2027 · 00:00',
    ]);
    expect(quadroDataEmDias('2027-01-01') - quadroDataEmDias('2026-12-31')).toBe(1);
    expect(quadroDataEmDias('2028-03-01') - quadroDataEmDias('2028-02-28')).toBe(2);
    expect(quadroHoraEmMinutos('03:17')).toBe(197);
  });
});
