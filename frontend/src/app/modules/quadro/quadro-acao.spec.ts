import { QuadroAcaoEnum, TipoQuadroEnum } from '@contratados-rpg/shared/enums';

import {
  type TitulosDoQuadro,
  descreverAcao,
  ehAcaoPrivada,
  registrarTitulos,
} from './quadro-acao';
import { fio, lugarNota, quadro } from './quadro-teste.fixtures';

const base = { campanhaId: 7, quadro: TipoQuadroEnum.JOGADOR };
const por = (tipo: QuadroAcaoEnum) => ({ acao: { usuarioId: 3, tipo } });
const removido = (ids: { lugarIds?: number[]; fioIds?: number[]; zonaIds?: number[] }) => ({
  ...base,
  lugarIds: [],
  fioIds: [],
  zonaIds: [],
  categoriaIds: [],
  notaIds: [],
  paginaIds: [],
  ...ids,
});

describe('última ação no quadro', () => {
  const titulos: TitulosDoQuadro = new Map();
  beforeAll(() => registrarTitulos(titulos, quadro()));

  it('descreve o que foi feito e quem fez', () => {
    const lugar = lugarNota(1);
    expect(
      descreverAcao({ tipo: 'lugar', evento: { ...base, lugar, ...por(QuadroAcaoEnum.MOVEU) } }, titulos),
    ).toEqual({ usuarioId: 3, texto: 'moveu “Nota 1001”' });
    expect(
      descreverAcao(
        { tipo: 'fio', evento: { ...base, fio: fio(10, 1, 2), ...por(QuadroAcaoEnum.LIGOU) } },
        titulos,
      )?.texto,
    ).toBe('ligou “Nota 1001” a “Nota 1002”');
  });

  it('nomeia o que saiu pelo título já visto', () => {
    const entrada = (ids: Parameters<typeof removido>[0], tipo: QuadroAcaoEnum) =>
      descreverAcao({ tipo: 'removido', evento: { ...removido(ids), ...por(tipo) } }, titulos)?.texto;
    expect(entrada({ lugarIds: [2], fioIds: [10] }, QuadroAcaoEnum.TIROU)).toBe(
      'tirou “Nota 1002” do quadro',
    );
    expect(entrada({ lugarIds: [99] }, QuadroAcaoEnum.TIROU)).toBe('tirou um item do quadro');
    expect(entrada({ fioIds: [10] }, QuadroAcaoEnum.CORTOU)).toBe('cortou um fio');
  });

  it('reconhece a ação sobre algo "Só eu vejo", para a prévia de espectador não a narrar', () => {
    const privada = lugarNota(1, {}, { privado: true });
    const atual = quadro({ lugares: [privada, lugarNota(2)] });
    const acao = por(QuadroAcaoEnum.MOVEU);
    expect(ehAcaoPrivada({ tipo: 'lugar', evento: { ...base, lugar: privada, ...acao } }, atual)).toBe(true);
    expect(ehAcaoPrivada({ tipo: 'fio', evento: { ...base, fio: fio(10, 2, 1), ...acao } }, atual)).toBe(true);
    expect(ehAcaoPrivada({ tipo: 'removido', evento: removido({ lugarIds: [1] }) }, atual)).toBe(true);
    expect(ehAcaoPrivada({ tipo: 'lugar', evento: { ...base, lugar: lugarNota(2), ...acao } }, atual)).toBe(false);
  });

  it('evento sem autor (privacidade, Biblioteca) não é ação de ninguém', () => {
    expect(descreverAcao({ tipo: 'removido', evento: removido({ lugarIds: [1] }) }, titulos)).toBeNull();
  });
});
