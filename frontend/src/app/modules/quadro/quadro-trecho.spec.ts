import { TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';

import type { QuadroAncoraTrechoDto } from '@contratados-rpg/shared/dtos/quadro';
import { QuadroAncoraTipoEnum } from '@contratados-rpg/shared/enums';

import { fio } from './quadro-teste.fixtures';
import { blocosDoMarkdown, contarTrechosLigados, ligacaoRepetida } from './quadro-trecho';

const ancora = (citacao: string, indiceBloco = 0): QuadroAncoraTrechoDto => ({
  tipo: QuadroAncoraTipoEnum.TRECHO,
  citacao,
  indiceBloco,
});
const PAGINA = ['A chave sumiu do quadro.', 'A câmera parou à meia-noite.'];

describe('quadro-trecho', () => {
  const blocos = (markdown: string) => blocosDoMarkdown(markdown, TestBed.inject(DomSanitizer));

  it('separa título, parágrafo, item sem a sublista, linha de tabela e código, sem formatação', () => {
    const markdown = [
      '# Depoimento',
      '',
      'Disse que **fechou** a [sala](https://x.dev) à meia-noite.',
      '',
      '<br />',
      '',
      '- chave',
      '    - reserva',
      '- câmera',
      '',
      '| Hora | Local |',
      '| - | - |',
      '| 00:00 | Sala |',
      '',
      '```',
      'log 1',
      'log 2',
      '```',
      '',
      '> citado\\',
      '> em duas',
    ].join('\n');
    expect(blocos(markdown)).toEqual([
      'Depoimento',
      'Disse que fechou a sala à meia-noite.',
      'chave',
      'reserva',
      'câmera',
      'Hora Local',
      '00:00 Sala',
      'log 1 log 2',
      'citado em duas',
    ]);
  });

  it('o parágrafo de um item de lista solta conta como o item', () => {
    expect(blocos('- um\n\n    dois\n\n- três')).toEqual(['um dois', 'três']);
  });

  it('conta blocos distintos e resolvidos', () => {
    const ancoras = [
      ancora(PAGINA[0]),
      ancora(PAGINA[0]),
      ancora(PAGINA[1], 1),
      ancora('outra coisa'),
      ancora(''),
    ];
    expect(contarTrechosLigados(ancoras, PAGINA)).toBe(2);
  });

  it('recusa por par e âncora: trechos diferentes podem repetir o par', () => {
    const inteiro = [fio(1, 1, 2)];
    const trecho = [fio(1, 1, 2, { ancoraOrigem: ancora(PAGINA[0]) })];
    const nova = (valor: QuadroAncoraTrechoDto | null, origemId = 1, destinoId = 2) => ({
      origemId,
      destinoId,
      ancora: valor,
    });
    expect(ligacaoRepetida(inteiro, nova(null, 2, 1), PAGINA)).toBe(true);
    expect(ligacaoRepetida(inteiro, nova(ancora(PAGINA[0])), PAGINA)).toBe(false);
    expect(ligacaoRepetida(trecho, nova(ancora(PAGINA[0])), PAGINA)).toBe(true);
    expect(ligacaoRepetida(trecho, nova(ancora(PAGINA[1], 1)), PAGINA)).toBe(false);
    expect(ligacaoRepetida(trecho, nova(null), PAGINA)).toBe(false);
    expect(ligacaoRepetida(trecho, nova(ancora(PAGINA[0]), 2, 1), PAGINA)).toBe(false);
  });
});

describe('ligacaoRepetida — ponto na foto', () => {
  const ponto = (x: number, y: number, rotulo: string | null = null) => ({
    tipo: QuadroAncoraTipoEnum.PONTO as const,
    x,
    y,
    rotulo,
  });
  const fios = [fio(10, 1, 2, { ancoraOrigem: ponto(0.5, 0.5, 'porta') })];
  const repetida = (nova: Parameters<typeof ligacaoRepetida>[1]) =>
    ligacaoRepetida(fios, nova, []);

  it('o mesmo par se liga por pontos diferentes, não pelo mesmo', () => {
    expect(repetida({ origemId: 1, destinoId: 2, ancora: ponto(0.5, 0.5) })).toBe(true);
    expect(repetida({ origemId: 1, destinoId: 2, ancora: ponto(0.5, 0.6) })).toBe(false);
    expect(repetida({ origemId: 2, destinoId: 1, ancora: ponto(0.5, 0.5) })).toBe(false);
  });

  it('o fio de um ponto não impede o fio do item inteiro, nem o contrário', () => {
    expect(repetida({ origemId: 1, destinoId: 2, ancora: null })).toBe(false);
    expect(
      ligacaoRepetida([fio(10, 1, 2)], { origemId: 1, destinoId: 2, ancora: ponto(0, 0) }, []),
    ).toBe(false);
  });
});
