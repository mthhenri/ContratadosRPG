import {
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
} from '@contratados-rpg/shared/enums';

import {
  type LeitorDoQuadro,
  agruparPorCategoria,
  assinaturaDoLugar,
  autorDoLugar,
  categoriasSugeridas,
  corLivre,
  formaDoLugar,
  lugaresNovos,
  podeEditarNota,
  podeMarcarPrivada,
  proximaCor,
  seloPrivado,
} from './quadro-apresentacao';
import { DATA, lugarDocumento, lugarNota, nota, quadro } from './quadro-teste.fixtures';

const mestre: LeitorDoQuadro = { usuarioId: 1, papel: TipoCampanhaMembroPapelEnum.MESTRE };
const ana: LeitorDoQuadro = { usuarioId: 2, papel: TipoCampanhaMembroPapelEnum.JOGADOR };
const bruno: LeitorDoQuadro = { usuarioId: 3, papel: TipoCampanhaMembroPapelEnum.JOGADOR };
const espectador: LeitorDoQuadro = {
  usuarioId: 4,
  papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
};

describe('quadro-apresentacao', () => {
  it('reconhece a forma do papel', () => {
    expect(formaDoLugar(lugarNota(1))).toBe('nota');
    expect(formaDoLugar(lugarDocumento(1, 5))).toBe('documento');
    expect(formaDoLugar(lugarDocumento(1, 5, TipoDocumentoEnum.IMAGEM))).toBe('foto');
  });

  it('na nota assina quem escreveu; no documento e na foto, quem prendeu', () => {
    expect(assinaturaDoLugar(lugarNota(1))).toBe('por Ana');
    expect(assinaturaDoLugar(lugarDocumento(1, 5))).toBe('preso por Bruno');
    expect(assinaturaDoLugar(lugarDocumento(1, 5, TipoDocumentoEnum.IMAGEM))).toBe(
      'preso por Bruno',
    );
    expect(autorDoLugar(lugarDocumento(1, 5))).toBe('Bruno');
  });

  it('documento sem registro de quem prendeu não assina', () => {
    const antigo = { ...lugarDocumento(1, 5), presoPorNome: null };
    expect(assinaturaDoLugar(antigo)).toBeNull();
    expect(autorDoLugar(antigo)).toBeNull();
  });

  it('nota compartilhada: qualquer jogador altera; o mestre e o espectador não', () => {
    const compartilhada = nota(1);
    expect(podeEditarNota(ana, compartilhada)).toBe(true);
    expect(podeEditarNota(bruno, compartilhada)).toBe(true);
    expect(podeEditarNota(mestre, compartilhada)).toBe(false);
    expect(podeEditarNota(espectador, compartilhada)).toBe(false);
    const privada = nota(2, { privado: true });
    expect(podeEditarNota(ana, privada)).toBe(true);
    expect(podeEditarNota(bruno, privada)).toBe(false);
    const doMestre = nota(3, { quadroOrigem: TipoQuadroEnum.MESTRE, usuarioAutorId: 1 });
    expect(podeEditarNota(mestre, doMestre)).toBe(true);
    expect(podeEditarNota(ana, doMestre)).toBe(false);
  });

  it('"Só eu vejo" é do jogador autor', () => {
    expect(podeMarcarPrivada(ana, nota(1))).toBe(true);
    expect(podeMarcarPrivada(bruno, nota(1))).toBe(false);
    expect(podeMarcarPrivada(mestre, nota(1, { usuarioAutorId: 1 }))).toBe(false);
  });

  it('o selo privado diz "Só você vê" à autora e "Privado" ao mestre', () => {
    const privado = lugarNota(1, {}, { privado: true });
    expect(seloPrivado(ana, privado)).toBe('Só você vê');
    expect(seloPrivado(mestre, privado)).toBe('Privado');
    expect(seloPrivado(ana, lugarNota(2))).toBeNull();
  });

  it('"Nova" é o que nasceu depois da leitura, sem contar privados', () => {
    const antes = Date.parse(DATA) - 1;
    const base = quadro({
      lugares: [
        lugarNota(1),
        lugarNota(2, {}, { privado: true }),
        lugarNota(3, { createdDate: '2027-01-01T00:00:00Z' }),
      ],
    });
    expect([...lugaresNovos(base, antes)]).toEqual([1, 3]);
    // Nota presa de novo: vale quando o item nasceu, não quando voltou ao quadro.
    expect([...lugaresNovos(base, Date.parse(DATA))]).toEqual([]);
  });

  it('paleta: gira as cores, escolhe a livre e sugere "Bastidor" só ao mestre', () => {
    expect(proximaCor(TipoQuadroCategoriaCorEnum.MAGENTA)).toBe(
      TipoQuadroCategoriaCorEnum.AMARELO,
    );
    expect(corLivre(quadro().categorias)).toBe(TipoQuadroCategoriaCorEnum.ROSA);
    expect(categoriasSugeridas(TipoQuadroEnum.JOGADOR).map((item) => item.nome)).toEqual([
      'Pista',
      'Suspeito',
      'Pergunta',
    ]);
    expect(categoriasSugeridas(TipoQuadroEnum.MESTRE).map((item) => item.nome)).toContain(
      'Bastidor',
    );
  });

  it('agrupa por categoria, com os sem categoria no fim e sem grupos vazios', () => {
    const base = quadro({
      lugares: [lugarNota(1), lugarNota(2, { categoriaId: 20 })],
    });
    expect(
      agruparPorCategoria(base).map((grupo) => [
        grupo.categoria?.nome ?? null,
        grupo.lugares.map((lugar) => lugar.id),
      ]),
    ).toEqual([
      ['Pista', [2]],
      [null, [1]],
    ]);
  });
});
