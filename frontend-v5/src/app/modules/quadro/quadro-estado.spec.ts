import {
  TipoDocumentoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
} from '@contratados-rpg/shared/enums';

import {
  aplicarCategoria,
  aplicarItensDoMestre,
  aplicarLugar,
  aplicarNota,
  aplicarRemocao,
  idDoItem,
  semPrivados,
} from './quadro-estado';
import { fio, lugarDocumento, lugarNota, nota, quadro } from './quadro-teste.fixtures';

const NADA = { lugarIds: [], fioIds: [], zonaIds: [], categoriaIds: [], notaIds: [], paginaIds: [] };

describe('quadro-estado', () => {
  it('um lugar é upsert por id: aplicar duas vezes não duplica', () => {
    const novo = lugarNota(3);
    const uma = aplicarLugar(quadro(), novo);
    const duas = aplicarLugar(uma, { ...novo, posicaoX: 999 });
    expect(duas.lugares.map((lugar) => lugar.id)).toEqual([1, 2, 3]);
    expect(duas.lugares[2].posicaoX).toBe(999);
  });

  it('prender de novo tira a nota das soltas', () => {
    const solta = nota(1003);
    const antes = quadro({ notasSoltas: [solta] });
    expect(aplicarLugar(antes, lugarNota(3)).notasSoltas).toEqual([]);
  });

  it('o conteúdo da nota vale para os lugares dela; sem lugar e nascida aqui, é solta', () => {
    const alterada = nota(1001, { titulo: 'Outro título' });
    expect(aplicarNota(quadro(), alterada).lugares[0].nota?.titulo).toBe('Outro título');
    expect(aplicarNota(quadro(), nota(5000)).notasSoltas.map((item) => item.id)).toEqual([5000]);
    const doMestre = nota(5001, { quadroOrigem: TipoQuadroEnum.MESTRE });
    expect(aplicarNota(quadro(), doMestre).notasSoltas).toEqual([]);
  });

  it('a remoção leva os fios do lugar e solta a categoria excluída', () => {
    const base = quadro({
      lugares: [lugarNota(1, { categoriaId: 20 }), lugarNota(2)],
      fios: [fio(10, 1, 2), fio(11, 2, 1)],
    });
    const semLugar = aplicarRemocao(base, { ...NADA, lugarIds: [2] });
    expect(semLugar.lugares.map((lugar) => lugar.id)).toEqual([1]);
    expect(semLugar.fios).toEqual([]);
    const semCategoria = aplicarRemocao(base, { ...NADA, categoriaIds: [20], zonaIds: [30] });
    expect(semCategoria.categorias).toEqual([]);
    expect(semCategoria.lugares[0].categoriaId).toBeNull();
    expect(semCategoria.zonas).toEqual([]);
  });

  it('categorias ficam na ordem do servidor', () => {
    const antes = { id: 21, nome: 'Antes', cor: TipoQuadroCategoriaCorEnum.AZUL, ordem: 0 };
    expect(aplicarCategoria(quadro(), antes).categorias.map((item) => item.id)).toEqual([21, 20]);
  });

  it('"Já está no seu quadro" acompanha o quadro do mestre carregado', () => {
    const mestre = quadro({
      tipo: TipoQuadroEnum.MESTRE,
      lugares: [lugarNota(9), lugarDocumento(8, 55)],
    });
    expect(aplicarItensDoMestre(quadro(), mestre).itensNoQuadroMestre).toEqual([
      { tipoItem: TipoQuadroItemEnum.NOTA, itemId: 1009 },
      { tipoItem: TipoQuadroItemEnum.DOCUMENTO, itemId: 55 },
    ]);
    expect(idDoItem(lugarDocumento(8, 55, TipoDocumentoEnum.IMAGEM))).toBe(55);
  });

  it('a prévia do espectador não mostra privado, nem os fios dele, nem as soltas privadas', () => {
    const base = quadro({
      lugares: [lugarNota(1), lugarNota(2, {}, { privado: true })],
      notasSoltas: [nota(1, { privado: true }), nota(2)],
    });
    const visto = semPrivados(base);
    expect(visto.lugares.map((lugar) => lugar.id)).toEqual([1]);
    expect(visto.fios).toEqual([]);
    expect(visto.notasSoltas.map((item) => item.id)).toEqual([2]);
    expect(visto.editavel).toBe(false);
  });
});
