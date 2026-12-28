/**
 * Linha do tempo do quadro (`quadro-09`): onde caem a faixa, as marcas e os papéis. Funções puras.
 * O eixo é **em colunas** (decisão do autor): uma por "Quando" distinto, com o intervalo escrito
 * entre elas; a distância não representa tempo. As posições dos papéis na linha são calculadas
 * aqui, nunca gravadas.
 */
import type { QuadroLugarDto, QuadroQuandoDto, QuadroZonaDto } from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroZonaEnum } from '@contratados-rpg/shared/enums';
import {
  compararQuadroQuando,
  formatarQuadroData,
  quadroDataEmDias,
  quadroHoraEmMinutos,
  quadroPartesDaData,
} from '@contratados-rpg/shared/validators';

import type { Ponto } from './quadro-geometria';

/** Distância da etiqueta da zona até a faixa. */
export const FAIXA_TOPO = 74;
export const FAIXA_ALTURA = 62;
export const FAIXA_LARGURA_PADRAO = 600;
/** Da etiqueta até o primeiro papel. */
const ITENS_TOPO = FAIXA_TOPO + FAIXA_ALTURA + 30;
const MARGEM = 20;
const FOLGA_COLUNA = 40;
const FOLGA_PILHA = 36;
/** Quanto abaixo da faixa ainda conta como soltar nela. */
const AREA_MINIMA = 240;

export interface FaixaDaLinha {
  readonly zonaId: number;
  /** Canto da faixa, no mundo. */
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  /** O mínimo que as colunas pedem; `0` na linha vazia. */
  readonly larguraDasColunas: number;
  /** Até onde, a partir do topo da faixa, um item solto entra na linha. */
  readonly alturaDaArea: number;
  readonly vazia: boolean;
  /** `x` das marcas, saltos e dias é relativo à faixa. */
  readonly marcas: readonly { readonly x: number; readonly hora: string }[];
  readonly saltos: readonly { readonly x: number; readonly texto: string }[];
  readonly dias: readonly { readonly x: number; readonly rotulo: string; readonly corte: boolean }[];
}

export interface LinhasDoTempo {
  readonly faixas: readonly FaixaDaLinha[];
  /** Posição calculada de cada lugar que está numa linha. */
  readonly posicoes: ReadonlyMap<number, Ponto>;
}

export interface ZonaPosta {
  readonly zona: QuadroZonaDto;
  readonly x: number;
  readonly y: number;
}

const chave = (quando: QuadroQuandoDto): string => `${quando.data ?? ''} ${quando.hora ?? ''}`;

/**
 * "+3h10" ou "+2d 4h" entre colunas vizinhas — só quando dá para saber: com o mesmo dia (ou ambas
 * sem data) e as duas horas, ou entre datas com ano. Sem ano ou sem hora não se inventa intervalo.
 */
function intervalo(a: QuadroQuandoDto, b: QuadroQuandoDto): string | null {
  let dias = 0;
  if (a.data !== b.data) {
    if (!a.data || !b.data || !quadroPartesDaData(a.data)?.ano || !quadroPartesDaData(b.data)?.ano) {
      return null;
    }
    dias = quadroDataEmDias(b.data) - quadroDataEmDias(a.data);
  }
  if (!a.hora || !b.hora) return dias ? `+${dias}d` : null;
  const minutos = dias * 1440 + quadroHoraEmMinutos(b.hora) - quadroHoraEmMinutos(a.hora);
  if (minutos >= 1440) {
    const resto = Math.floor((minutos % 1440) / 60);
    return `+${Math.floor(minutos / 1440)}d${resto ? ` ${resto}h` : ''}`;
  }
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (!horas) return `+${resto}min`;
  return `+${horas}h${resto ? String(resto).padStart(2, '0') : ''}`;
}

/** Os "Quando" distintos dos itens de uma linha, em ordem. */
export function quandosDaLinha(
  lugares: readonly QuadroLugarDto[],
  zonaId: number,
): QuadroQuandoDto[] {
  const distintos = new Map<string, QuadroQuandoDto>();
  for (const lugar of lugares) {
    if (lugar.linhaZonaId === zonaId && lugar.quando) distintos.set(chave(lugar.quando), lugar.quando);
  }
  return [...distintos.values()].sort(compararQuadroQuando);
}

/** O "Quando" vizinho que já existe na linha — o que as setas aplicam; `null` na ponta. */
export function quandoVizinho(
  lugares: readonly QuadroLugarDto[],
  lugar: QuadroLugarDto,
  direcao: -1 | 1,
): QuadroQuandoDto | null {
  if (lugar.linhaZonaId === null || !lugar.quando) return null;
  const quandos = quandosDaLinha(lugares, lugar.linhaZonaId);
  const atual = quandos.findIndex((quando) => chave(quando) === chave(lugar.quando!));
  return quandos[atual + direcao] ?? null;
}

export function montarLinhas(
  zonas: readonly ZonaPosta[],
  lugares: readonly QuadroLugarDto[],
  alturaDe: (lugarId: number) => number,
  larguraEmAjuste: { readonly zonaId: number; readonly largura: number } | null = null,
): LinhasDoTempo {
  const posicoes = new Map<number, Ponto>();
  const faixas: FaixaDaLinha[] = [];
  for (const { zona, x, y } of zonas) {
    if (zona.tipo !== TipoQuadroZonaEnum.LINHA_DO_TEMPO) continue;
    const naLinha = lugares.filter((lugar) => lugar.linhaZonaId === zona.id && lugar.quando);
    const marcas: { x: number; hora: string }[] = [];
    const saltos: { x: number; texto: string }[] = [];
    const dias: { x: number; rotulo: string; corte: boolean }[] = [];
    let fimDaColuna = MARGEM;
    let fundo = 0;
    let anterior: QuadroQuandoDto | null = null;

    for (const quando of quandosDaLinha(lugares, zona.id)) {
      // Mesma hora empilha, na ordem em que os itens foram presos.
      const pilha = naLinha
        .filter((lugar) => chave(lugar.quando!) === chave(quando))
        .sort((a, b) => a.id - b.id);
      const largura = Math.max(...pilha.map((lugar) => lugar.largura)) + FOLGA_COLUNA;
      const centro = fimDaColuna + largura / 2;
      marcas.push({ x: centro, hora: quando.hora ?? 'sem hora' });
      if (!anterior || anterior.data !== quando.data) {
        dias.push({
          x: fimDaColuna,
          rotulo: quando.data === null ? 'Sem data' : formatarQuadroData(quando.data),
          corte: anterior !== null,
        });
      }
      const texto = anterior ? intervalo(anterior, quando) : null;
      if (texto) saltos.push({ x: fimDaColuna, texto });

      let topo = ITENS_TOPO;
      for (const lugar of pilha) {
        posicoes.set(lugar.id, { x: x + centro - lugar.largura / 2, y: y + topo });
        topo += alturaDe(lugar.id) + FOLGA_PILHA;
      }
      fundo = Math.max(fundo, topo);
      fimDaColuna += largura;
      anterior = quando;
    }

    const pedida =
      larguraEmAjuste?.zonaId === zona.id
        ? larguraEmAjuste.largura
        : (zona.largura ?? FAIXA_LARGURA_PADRAO);
    faixas.push({
      zonaId: zona.id,
      x,
      y: y + FAIXA_TOPO,
      largura: Math.max(pedida, naLinha.length ? fimDaColuna + MARGEM : 0),
      larguraDasColunas: naLinha.length ? fimDaColuna + MARGEM : 0,
      alturaDaArea: Math.max(fundo - FAIXA_TOPO, FAIXA_ALTURA + AREA_MINIMA),
      vazia: naLinha.length === 0,
      marcas,
      saltos,
      dias,
    });
  }
  return { faixas, posicoes };
}

/** A faixa sob um ponto do mundo — onde um item solto entra na linha. */
export function faixaSob(faixas: readonly FaixaDaLinha[], ponto: Ponto): FaixaDaLinha | null {
  return (
    faixas.find(
      (faixa) =>
        ponto.x >= faixa.x &&
        ponto.x <= faixa.x + faixa.largura &&
        ponto.y >= faixa.y - 10 &&
        ponto.y <= faixa.y + faixa.alturaDaArea,
    ) ?? null
  );
}
