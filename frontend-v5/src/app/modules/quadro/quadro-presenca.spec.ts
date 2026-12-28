import type { QuadroPresencaRecebidaDto } from '@contratados-rpg/shared/dtos/quadro';
import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from '@contratados-rpg/shared/enums';

import {
  type Presentes,
  aplicarPresenca,
  expirarPresentes,
  fiosPuxados,
  maosNoQuadro,
  seguradosPorOutros,
} from './quadro-presenca';

const nomeDe = (id: number) => `Pessoa ${id}`;

function anuncio(
  dados: Partial<QuadroPresencaRecebidaDto> = {},
  presenca: object = {},
): QuadroPresencaRecebidaDto {
  return {
    campanhaId: 7,
    conexaoId: 'a',
    usuarioId: 3,
    papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    presenca: {
      quadro: TipoQuadroEnum.JOGADOR,
      cor: '#22c55e',
      mao: { x: 10, y: 20 },
      segura: { tipo: 'lugar', id: 1, x: 5, y: 6 },
      fio: null,
      ...presenca,
    },
    ...dados,
  };
}

const com = (...eventos: [QuadroPresencaRecebidaDto, number][]): Presentes =>
  eventos.reduce<Presentes>((mapa, [e, agora]) => aplicarPresenca(mapa, e, agora), new Map());

describe('presença no quadro', () => {
  it('mostra a mão, o item segurado com o dono e some na saída', () => {
    const presentes = com([anuncio(), 0]);
    expect(maosNoQuadro(presentes, 0, nomeDe)).toEqual([
      { conexaoId: 'a', nome: 'Pessoa 3', cor: '#22c55e', x: 10, y: 20, segurando: true },
    ]);
    expect(seguradosPorOutros(presentes, 0, nomeDe).get('lugar:1')?.nome).toBe('Pessoa 3');
    expect(aplicarPresenca(presentes, anuncio({ presenca: null }), 1).size).toBe(0);
  });

  it('a mão do mestre aparece e nunca segura item', () => {
    const presentes = com([anuncio({ papel: TipoCampanhaMembroPapelEnum.MESTRE }), 0]);
    expect(maosNoQuadro(presentes, 0, nomeDe)[0].segurando).toBe(false);
    expect(seguradosPorOutros(presentes, 0, nomeDe).size).toBe(0);
  });

  it('a mão parada some depois de 60 s, mas a pessoa continua enquanto se anuncia', () => {
    const presentes = com([anuncio(), 0], [anuncio(), 30_000], [anuncio(), 61_000]);
    expect(maosNoQuadro(presentes, 61_000, nomeDe)).toEqual([]);
    expect(seguradosPorOutros(presentes, 61_000, nomeDe).size).toBe(0);
    expect(expirarPresentes(presentes, 62_000).size).toBe(1);
    expect(expirarPresentes(presentes, 136_001).size).toBe(0);
  });

  it('com a mão num item privado, a pessoa continua ali sem mão', () => {
    const escondida = anuncio({ presenca: null, privada: true });
    const presentes = aplicarPresenca(com([anuncio(), 0]), escondida, 50_000);
    expect(maosNoQuadro(presentes, 50_000, nomeDe)).toEqual([]);
    expect(seguradosPorOutros(presentes, 50_000, nomeDe).size).toBe(0);
    expect(expirarPresentes(presentes, 80_000).size).toBe(1);
    expect(aplicarPresenca(new Map(), escondida, 0).size).toBe(0);
  });

  it('ignora anúncio mal formado sem apagar quem estava', () => {
    const presentes = com([anuncio(), 0]);
    expect(aplicarPresenca(presentes, anuncio({}, { cor: 'url(x)' }), 1)).toBe(presentes);
  });

  it('o fio puxado vai da origem até a mão', () => {
    const presentes = com([anuncio({}, { segura: null, fio: { origemId: 2, bloco: 1 } }), 0]);
    expect(fiosPuxados(presentes, 0)).toEqual([
      { conexaoId: 'a', origemId: 2, bloco: 1, ponta: { x: 10, y: 20 } },
    ]);
  });
});
