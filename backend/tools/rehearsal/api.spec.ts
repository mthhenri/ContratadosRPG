import { describe, expect, it } from 'vitest';
import { exigirApiLocal } from './api';

describe('exigirApiLocal', () => {
  it('aceita a API desta máquina e tira a barra do fim', () => {
    expect(exigirApiLocal('http://localhost:3100/')).toBe('http://localhost:3100');
    expect(exigirApiLocal('http://127.0.0.1:3200')).toBe('http://127.0.0.1:3200');
  });

  it.each([undefined, '', 'https://exemplo.com', 'https://localhost.exemplo.com', 'http://localhost@exemplo.com'])(
    'recusa %s',
    (endereco) => {
      expect(() => exigirApiLocal(endereco)).toThrow('Ensaio recusado');
    },
  );
});
