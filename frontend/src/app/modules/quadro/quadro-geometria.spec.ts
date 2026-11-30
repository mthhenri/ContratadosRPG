import {
  ESCALA_ENQUADRADA_MAXIMA,
  ESCALA_MAXIMA,
  ESCALA_MINIMA,
  ampliarNoPonto,
  centralizar,
  curvaDoFio,
  enquadrar,
  paraMundo,
  paraTela,
  passouDoLimiar,
  pontoCoberto,
  pontoDoAlfinete,
  pontoDoTrecho,
  pontoNoPapelGirado,
} from './quadro-geometria';

describe('quadro-geometria', () => {
  it('põe o alfinete no topo central do papel', () => {
    expect(pontoDoAlfinete(100, 40, 250)).toEqual({ x: 225, y: 52 });
  });

  it('a ponta de um trecho fica na margem direita, na primeira linha do bloco', () => {
    expect(pontoDoTrecho(100, 40, 340, 60)).toEqual({ x: 422, y: 112 });
  });

  it('converte tela e mundo como inversos', () => {
    const vista = { x: 30, y: -10, escala: 0.5 };
    expect(paraMundo(vista, paraTela(vista, { x: 200, y: 80 }))).toEqual({ x: 200, y: 80 });
  });

  it('dá zoom mantendo parado o ponto sob o cursor, dentro dos limites', () => {
    const vista = { x: 10, y: 20, escala: 1 };
    const centro = { x: 300, y: 200 };
    const ampliada = ampliarNoPonto(vista, centro, 1.5);
    expect(paraMundo(ampliada, centro)).toEqual(paraMundo(vista, centro));
    expect(ampliarNoPonto(vista, centro, 100).escala).toBe(ESCALA_MAXIMA);
    expect(ampliarNoPonto(vista, centro, 0.001).escala).toBe(ESCALA_MINIMA);
  });

  it('o fio é uma curva com caída, limitada em fios longos', () => {
    const curta = curvaDoFio({ x: 0, y: 0 }, { x: 100, y: 0 });
    expect(curta.caminho).toBe('M0 0 Q50 20 100 0');
    expect(curta.meio).toEqual({ x: 50, y: 10 });
    expect(curvaDoFio({ x: 0, y: 0 }, { x: 4000, y: 0 }).caminho).toBe('M0 0 Q2000 170 4000 0');
  });

  it('enquadra as caixas no meio, sem ampliar demais', () => {
    const area = { largura: 1000, altura: 600 };
    const vista = enquadrar([{ x: 0, y: 0, largura: 200, altura: 100 }], area)!;
    expect(vista.escala).toBe(ESCALA_ENQUADRADA_MAXIMA);
    expect(paraTela(vista, { x: 100, y: 50 })).toEqual({ x: 500, y: 300 });
    const grande = enquadrar([{ x: -5000, y: 0, largura: 10000, altura: 500 }], area)!;
    expect(grande.escala).toBe(ESCALA_MINIMA);
  });

  it('não enquadra o vazio nem uma área sem tamanho', () => {
    expect(enquadrar([], { largura: 100, altura: 100 })).toBeNull();
    const caixa = { x: 0, y: 0, largura: 1, altura: 1 };
    expect(enquadrar([caixa], { largura: 0, altura: 0 })).toBeNull();
  });

  it('centraliza um ponto sem mudar a escala', () => {
    const vista = centralizar(
      { x: 0, y: 0, escala: 0.5 },
      { x: 400, y: 200 },
      { largura: 800, altura: 600 },
    );
    expect(paraTela(vista, { x: 400, y: 200 })).toEqual({ x: 400, y: 300 });
  });

  it('o toque precisa andar mais que o mouse para virar arrasto', () => {
    const inicio = { x: 0, y: 0 };
    expect(passouDoLimiar(inicio, { x: 6, y: 0 }, false)).toBe(true);
    expect(passouDoLimiar(inicio, { x: 6, y: 0 }, true)).toBe(false);
    expect(passouDoLimiar(inicio, { x: 10, y: 0 }, true)).toBe(true);
    expect(passouDoLimiar(inicio, { x: 4, y: 0 }, false)).toBe(false);
  });
});

describe('pontoCoberto', () => {
  const papel = { x: 0, y: 0, largura: 100, altura: 100, nivel: 0 };
  const outro = { ...papel, x: 50 };

  it('quem é pintado depois cobre, e quem foi pintado antes não', () => {
    expect(pontoCoberto([papel, outro], 0, { x: 60, y: 12 })).toBe(true);
    expect(pontoCoberto([papel, outro], 0, { x: 40, y: 12 })).toBe(false);
    expect(pontoCoberto([papel, outro], 1, { x: 60, y: 12 })).toBe(false);
  });

  it('o papel elevado passa à frente da ordem de pintura', () => {
    const elevado = { ...papel, nivel: 1 };
    expect(pontoCoberto([elevado, outro], 0, { x: 60, y: 12 })).toBe(false);
    expect(pontoCoberto([elevado, outro], 1, { x: 60, y: 12 })).toBe(true);
  });
});

describe('ponto na foto girada', () => {
  const papel = { x: 100, y: 50, largura: 200, rotacao: 0 };

  it('sem rotação, é a posição do papel mais a de dentro dele', () => {
    expect(pontoNoPapelGirado(papel, { x: 30, y: 40 })).toEqual({ x: 130, y: 90 });
  });

  it('gira em torno do topo central, no sentido do rotate() do CSS', () => {
    // O pivô é (200, 50): 100 abaixo dele, num giro de 90 graus, vai para 100 à esquerda.
    const girado = pontoNoPapelGirado({ ...papel, rotacao: 90 }, { x: 100, y: 100 });
    expect(girado.x).toBeCloseTo(100);
    expect(girado.y).toBeCloseTo(50);
    const leve = pontoNoPapelGirado({ ...papel, rotacao: 3 }, { x: 100, y: 200 });
    expect(leve.x).toBeCloseTo(200 - 200 * Math.sin(Math.PI / 60));
    expect(leve.y).toBeCloseTo(50 + 200 * Math.cos(Math.PI / 60));
  });
});
