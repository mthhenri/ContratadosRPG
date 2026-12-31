import { describe, expect, it } from 'vitest';
import { construirChaveTexto } from './storage-key.util';
import { StorageFolderEnum } from './storage-provider.interface';

describe('construirChaveTexto (pn-02)', () => {
  it.each(['1.1.0.md', 'indice.json', 'nota_a-b.md'])('monta patchnotes/%s', (nome) => {
    expect(construirChaveTexto(StorageFolderEnum.PATCHNOTES, nome)).toBe(`patchnotes/${nome}`);
  });

  it.each([
    '',
    '../indice.json',
    'a/../b.md',
    'sub/arquivo.md',
    '..',
    '.oculto',
    'a\\b.md',
    'com espaço.md',
    'nulo\0.md',
    '%2e%2e',
  ])('recusa o nome %j', (nome) => {
    expect(() => construirChaveTexto(StorageFolderEnum.PATCHNOTES, nome)).toThrow('inválido');
  });
});
