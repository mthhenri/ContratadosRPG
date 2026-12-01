import type { QuadroLugarDto, QuadroZonaDto } from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroZonaEnum } from '@contratados-rpg/shared/enums';

import { lugarNota } from './quadro-teste.fixtures';
import { faixaSob, montarLinhas, quandoVizinho } from './quadro-tempo';

const zona: QuadroZonaDto = {
  id: 9,
  tipo: TipoQuadroZonaEnum.LINHA_DO_TEMPO,
  nome: 'Linha do tempo',
  posicaoX: 100,
  posicaoY: 50,
  largura: null,
};
/** `dia` é o dia de fevereiro de 2026; `null`, sem data. */
const data = (dia: number | null): string | null => (dia === null ? null : `2026-02-0${dia}`);
const item = (id: number, dia: number | null, hora: string): QuadroLugarDto => ({
  ...lugarNota(id),
  largura: 250,
  quando: { data: data(dia), hora },
  linhaZonaId: 9,
});
const lugares = [item(1, 2, '03:17'), item(2, 1, '22:40'), item(3, 2, '03:17'), item(4, null, '09:00')];
const montar = (lista = lugares) =>
  montarLinhas([{ zona, x: 100, y: 50 }], lista, () => 120);

describe('linha do tempo em colunas (quadro-09)', () => {
  it('uma coluna por "Quando", sem dia antes do Dia 1, e a mesma hora empilha', () => {
    const { faixas, posicoes } = montar();
    expect(faixas[0].marcas.map((marca) => marca.hora)).toEqual(['09:00', '22:40', '03:17']);
    expect(faixas[0].dias.map((dia) => dia.rotulo)).toEqual([
      'Sem data',
      '01/02/2026',
      '02/02/2026',
    ]);
    expect(faixas[0].saltos.map((salto) => salto.texto)).toEqual(['+4h37']);
    expect(posicoes.get(4)!.x).toBeLessThan(posicoes.get(2)!.x);
    expect(posicoes.get(1)!.x).toBe(posicoes.get(3)!.x);
    expect(posicoes.get(3)!.y).toBe(posicoes.get(1)!.y + 156);
  });

  it('dia sem ano vem antes dos datados, e sem hora abre o dia, sem inventar intervalo', () => {
    const com = (id: number, quando: { data: string | null; hora: string | null }) => ({
      ...item(id, null, '00:00'),
      quando,
    });
    const { faixas } = montar([
      com(1, { data: '2026-02-06', hora: '10:00' }),
      com(2, { data: '--02-06', hora: null }),
      com(3, { data: '--02-06', hora: '09:00' }),
      com(4, { data: '2026-02-08', hora: null }),
    ]);
    expect(faixas[0].dias.map((dia) => dia.rotulo)).toEqual(['06/02', '06/02/2026', '08/02/2026']);
    expect(faixas[0].marcas.map((marca) => marca.hora)).toEqual([
      'sem hora',
      '09:00',
      '10:00',
      'sem hora',
    ]);
    expect(faixas[0].saltos.map((salto) => salto.texto)).toEqual(['+2d']);
  });

  it('as setas levam ao "Quando" vizinho que já existe, e param nas pontas', () => {
    expect(quandoVizinho(lugares, lugares[0], -1)).toEqual({ data: '2026-02-01', hora: '22:40' });
    expect(quandoVizinho(lugares, lugares[0], 1)).toBeNull();
    expect(quandoVizinho(lugares, lugares[3], -1)).toBeNull();
  });

  it('a faixa vazia tem a largura padrão e recebe o que é solto sobre ela', () => {
    const { faixas } = montar([]);
    expect(faixas[0].vazia).toBe(true);
    expect(faixas[0].largura).toBe(600);
    expect(faixaSob(faixas, { x: 400, y: 150 })?.zonaId).toBe(9);
    expect(faixaSob(faixas, { x: 800, y: 150 })).toBeNull();
    expect(faixaSob(faixas, { x: 400, y: 60 })).toBeNull();
  });
});
