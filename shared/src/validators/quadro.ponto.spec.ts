import { describe, expect, it } from 'vitest';
import { normalizarPonto, posicionarPonto } from './quadro.ponto';

const caixa = { esquerda: 10, topo: 20, largura: 200, altura: 400 };

describe('ponto na foto', () => {
  it('o clique vira fração da imagem e volta ao mesmo lugar', () => {
    const ponto = normalizarPonto({ x: 60, y: 320 }, caixa);
    expect(ponto).toEqual({ x: 0.25, y: 0.75 });
    expect(posicionarPonto(ponto, caixa)).toEqual({ x: 60, y: 320 });
  });

  it('acompanha a imagem movida e desenhada em outra largura', () => {
    const outra = { esquerda: 500, topo: -40, largura: 300, altura: 600 };
    expect(posicionarPonto({ x: 0.25, y: 0.75 }, outra)).toEqual({ x: 575, y: 410 });
  });

  it('encosta na borda o que cai fora e não divide por zero', () => {
    expect(normalizarPonto({ x: -5, y: 999 }, caixa)).toEqual({ x: 0, y: 1 });
    expect(normalizarPonto({ x: 50, y: 50 }, { ...caixa, largura: 0 }).x).toBe(0);
  });

  it('guarda quatro casas', () => {
    expect(normalizarPonto({ x: 10 + 200 / 3, y: 20 }, caixa).x).toBe(0.3333);
  });
});
