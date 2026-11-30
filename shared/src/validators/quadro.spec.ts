import { describe, expect, it } from 'vitest';
import { QuadroAncoraTipoEnum } from '../enums';
import { validarQuadroAncora } from './quadro.validators';

describe('validarQuadroAncora', () => {
  const trecho = {
    tipo: QuadroAncoraTipoEnum.TRECHO,
    citacao: 'Fechei a sala às 02:50.',
    indiceBloco: 0,
  };
  const ponto = { tipo: QuadroAncoraTipoEnum.PONTO, x: 0.5, y: 1, rotulo: null };

  it('aceita trecho e ponto bem formados', () => {
    expect(validarQuadroAncora(trecho)).toBe(true);
    expect(validarQuadroAncora(ponto)).toBe(true);
    expect(validarQuadroAncora({ ...ponto, rotulo: 'Porta do porão' })).toBe(true);
  });

  it('recusa ponto fora da imagem, rótulo longo e trecho sem citação', () => {
    expect(validarQuadroAncora({ ...ponto, x: 1.01 })).toBe(false);
    expect(validarQuadroAncora({ ...ponto, y: -0.1 })).toBe(false);
    expect(validarQuadroAncora({ ...ponto, rotulo: 'x'.repeat(41) })).toBe(false);
    expect(validarQuadroAncora({ ...ponto, rotulo: '\ud83d' })).toBe(false);
    expect(validarQuadroAncora({ ...trecho, citacao: '' })).toBe(false);
    expect(validarQuadroAncora({ ...trecho, indiceBloco: -1 })).toBe(false);
    expect(validarQuadroAncora({ ...trecho, indiceBloco: null })).toBe(false);
  });

  it('recusa valor que não é âncora', () => {
    expect(validarQuadroAncora(null)).toBe(false);
    expect(validarQuadroAncora('PONTO')).toBe(false);
    expect(validarQuadroAncora({ tipo: 'OUTRO' })).toBe(false);
  });
});
