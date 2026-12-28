import {
  completarData,
  completarHora,
  dataParaIso,
  mascararData,
  mascararHora,
} from './quadro-quando-mascara';

describe('autoformatação do "Quando"', () => {
  it('põe os separadores enquanto se digita, sem atrapalhar o apagar', () => {
    expect(['1', '12', '120', '1200'].map(mascararHora)).toEqual(['1', '12', '12:0', '12:00']);
    expect(mascararHora('930')).toBe('9:30');
    expect(mascararHora('12h30')).toBe('12:30');
    expect(['06', '0602', '06022026'].map(mascararData)).toEqual(['06', '06/02', '06/02/2026']);
    expect(mascararData('6/2/2026')).toBe('6/2/2026');
    expect(mascararData('06/')).toBe('06/');
  });

  it('tecla a tecla, como no campo, nada se perde', () => {
    const teclar = (mascara: (texto: string) => string, teclas: string) =>
      [...teclas].reduce((valor, tecla) => mascara(valor + tecla), '');
    expect(teclar(mascararData, '06022026')).toBe('06/02/2026');
    expect(teclar(mascararData, '6/2/2026')).toBe('6/2/2026');
    expect(teclar(mascararHora, '1200')).toBe('12:00');
    expect(teclar(mascararHora, '0317')).toBe('03:17');
    expect(teclar(mascararHora, '12:00')).toBe('12:00');
  });

  it('completa ao sair do campo', () => {
    expect(['12', '9', '9:3', '12:00', ''].map(completarHora)).toEqual([
      '12:00',
      '09:00',
      '09:30',
      '12:00',
      '',
    ]);
    expect(completarData('6/2/2026')).toBe('06/02/2026');
    expect(completarData('06/02/26')).toBe('06/02/26');
    expect(dataParaIso('06/02/2026')).toBe('2026-02-06');
    expect(dataParaIso('06/02')).toBe('--02-06');
    expect(dataParaIso('06/02/26')).toBeNull();
    expect(dataParaIso('06')).toBeNull();
    expect(completarData('6/2')).toBe('06/02');
  });
});
