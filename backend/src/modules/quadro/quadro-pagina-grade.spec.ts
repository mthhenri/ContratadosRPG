import { describe, expect, it } from 'vitest';
import { escolherCasaDaGrade, posicionarZonaDoCaderno } from './quadro-pagina-grade';

describe('grade da zona "Do Caderno"', () => {
  it('nasce na origem num quadro vazio e abaixo do que já existe', () => {
    expect(posicionarZonaDoCaderno([])).toEqual({ posicaoX: 0, posicaoY: 0 });
    expect(
      posicionarZonaDoCaderno([
        { posicaoX: 300, posicaoY: 100 },
        { posicaoX: -50, posicaoY: 20 },
      ]),
    ).toEqual({ posicaoX: -50, posicaoY: 580 });
  });

  it('enche a linha de quatro e depois desce, pulando casas ocupadas', () => {
    const zona = { posicaoX: 0, posicaoY: 0 };
    const lugares: { posicaoX: number; posicaoY: number }[] = [];
    for (let indice = 0; indice < 5; indice += 1) {
      lugares.push(escolherCasaDaGrade(zona, lugares));
    }
    expect(lugares.map((lugar) => [lugar.posicaoX, lugar.posicaoY])).toEqual([
      [0, 90],
      [380, 90],
      [760, 90],
      [1140, 90],
      [0, 510],
    ]);
    expect(escolherCasaDaGrade(zona, [lugares[0], lugares[2]])).toEqual(lugares[1]);
  });
});
