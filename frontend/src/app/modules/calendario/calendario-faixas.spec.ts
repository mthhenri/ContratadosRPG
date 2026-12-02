import type { CalendarioAnexoDto, CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';

import {
  agruparAgenda,
  eventosDoDia,
  eventosParaFaixas,
  janelaDaAgenda,
  janelaDoMes,
  marcadoresDeAnexos,
} from './calendario-faixas';
import { rotuloData, rotuloDataCompleta, rotuloMes, rotuloPeriodo } from './calendario-rotulos';

function evento(id: number, inicio: string, fim: string | null, extra: Partial<CalendarioEventoDto> = {}): CalendarioEventoDto {
  return {
    id,
    campanhaId: 1,
    usuarioAutorId: 2,
    titulo: `E${id}`,
    descricao: null,
    inicioData: inicio,
    fimData: fim,
    cor: '#aabbcc',
    oculto: false,
    editavel: true,
    anexos: [],
    ...extra,
  };
}

describe('janelas', () => {
  it('a janela do mês vai do domingo de borda ao sábado de borda', () => {
    expect(janelaDoMes(2026, 3)).toEqual({ inicioData: '2026-03-01', fimData: '2026-04-04' });
    expect(janelaDoMes(2026, 1)).toEqual({ inicioData: '2025-12-28', fimData: '2026-01-31' });
  });

  it('a janela da agenda cabe no limite do backend (400 dias)', () => {
    expect(janelaDaAgenda('2026-03-08')).toEqual({ inicioData: '2026-01-22', fimData: '2026-07-06' });
  });
});

describe('eventosParaFaixas', () => {
  it('acontecimento de vários dias vira faixa e o de um dia vira ponto, com texto por contraste', () => {
    const faixas = eventosParaFaixas(
      [evento(1, '2026-03-02', '2026-03-05'), evento(2, '2026-03-10', null, { cor: '#1a1e24' })],
      2026,
      3,
      '2026-03-08',
    );
    expect(faixas.find((faixa) => faixa.id === 1)).toMatchObject({ estilo: 'faixa', corTexto: '#1a1e24', planejado: false });
    expect(faixas.find((faixa) => faixa.id === 2)).toMatchObject({ estilo: 'ponto', corTexto: '#e5e7eb', planejado: true });
  });

  it('faixa que cruza a semana gera um pedaço por semana', () => {
    const faixas = eventosParaFaixas([evento(1, '2026-03-06', '2026-03-10')], 2026, 3, null);
    expect(faixas.map((faixa) => faixa.semana)).toEqual([0, 1]);
    expect(faixas.every((faixa) => faixa.planejado === false)).toBe(true);
  });

  it('acontecimento oculto é identificado no rótulo (só o mestre o recebe)', () => {
    const [faixa] = eventosParaFaixas([evento(1, '2026-03-10', null, { oculto: true })], 2026, 3, null);
    expect(faixa.rotulo).toBe('E1 (oculto)');
  });
});

describe('marcadoresDeAnexos', () => {
  const anexo = (extra: Partial<CalendarioAnexoDto>): CalendarioAnexoDto => ({
    id: 1, tipo: 'DOCUMENTO' as never, eventoId: null, anexoData: null, usuarioAutorId: 2, bloqueado: false,
    titulo: 'x', documentoId: 1, paginaCadernoId: null, paginaTipo: null, autorNome: null, removivel: true, ...extra,
  });

  it('conta os anexos do dia e os do acontecimento em cada dia da faixa', () => {
    const marcadores = marcadoresDeAnexos(
      [evento(1, '2026-03-02', '2026-03-04', { anexos: [anexo({ eventoId: 1 }), anexo({ id: 2, eventoId: 1 })] })],
      [anexo({ id: 3, anexoData: '2026-03-03' })],
      '2026-03-01',
      '2026-04-04',
    );
    expect(marcadores).toEqual({ '2026-03-02': 2, '2026-03-03': 3, '2026-03-04': 2 });
  });

  it('recorta o acontecimento que começa antes ou termina depois da janela', () => {
    const marcadores = marcadoresDeAnexos(
      [evento(1, '2026-02-27', '2026-03-02', { anexos: [anexo({ eventoId: 1 })] })],
      [],
      '2026-03-01',
      '2026-04-04',
    );
    expect(Object.keys(marcadores)).toEqual(['2026-03-01', '2026-03-02']);
  });
});

describe('eventosDoDia e agenda', () => {
  const eventos = [
    evento(1, '2026-03-02', '2026-03-05'),
    evento(2, '2026-03-05', null),
    evento(3, '2026-03-08', '2026-03-09'),
    evento(4, '2026-03-12', null),
    evento(5, '2026-02-20', '2026-02-21'),
  ];

  it('lista os que tocam o dia, inclusive o último dia da faixa', () => {
    expect(eventosDoDia(eventos, '2026-03-05').map((e) => e.id)).toEqual([1, 2]);
    expect(eventosDoDia(eventos, '2026-03-06')).toEqual([]);
  });

  it('agrupa em por vir, hoje e antes, cada um na sua ordem', () => {
    const grupos = agruparAgenda(eventos, '2026-03-08');
    expect(grupos.hoje.map((e) => e.id)).toEqual([3]);
    expect(grupos.porVir.map((e) => e.id)).toEqual([4]);
    expect(grupos.antes.map((e) => e.id)).toEqual([1, 2, 5]);
  });
});

describe('rótulos', () => {
  it('formata sem construir Date', () => {
    expect(rotuloMes(2026, 3)).toBe('março de 2026');
    expect(rotuloData('2026-03-08')).toBe('8 de março de 2026');
    expect(rotuloDataCompleta('2026-03-08')).toBe('domingo, 8 de março de 2026');
    expect(rotuloPeriodo('2026-03-02', '2026-03-05')).toBe('2 mar – 5 mar');
    expect(rotuloPeriodo('2026-03-02', null)).toBe('2 mar');
    expect(rotuloData('lixo')).toBe('lixo');
  });
});
