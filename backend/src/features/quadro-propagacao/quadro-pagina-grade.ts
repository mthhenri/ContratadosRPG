/**
 * Grade da zona "Do Caderno": onde cai a página que nasce fora do quadro. Funções puras. A migration
 * `0044` usa as mesmas medidas.
 */

export const QUADRO_ZONA_DO_CADERNO = 'Do Caderno';
/** Zona onde cai o documento revelado pelo mestre quando não há espaço livre (`quadro-08`). */
export const QUADRO_ZONA_DO_MESTRE = 'Do mestre';

const COLUNAS = 4;
const PASSO_X = 380;
const PASSO_Y = 420;
/** Distância entre a etiqueta da zona e a primeira linha. */
const RECUO_Y = 90;
/** Folga entre a zona nova e o que o quadro já tem. */
const FOLGA_ABAIXO = 480;

interface Ponto {
  readonly posicaoX: number;
  readonly posicaoY: number;
}

/** Onde nasce a zona: abaixo de tudo o que o quadro já tem, alinhada à esquerda. */
export function posicionarZonaDoCaderno(ocupados: readonly Ponto[]): Ponto {
  if (ocupados.length === 0) {
    return { posicaoX: 0, posicaoY: 0 };
  }
  return {
    posicaoX: Math.min(...ocupados.map((ponto) => ponto.posicaoX)),
    posicaoY: Math.max(...ocupados.map((ponto) => ponto.posicaoY)) + FOLGA_ABAIXO,
  };
}

/** O que um item cobre no quadro, em tamanho estimado: o servidor não mede o papel desenhado. */
export interface AreaOcupada extends Ponto {
  readonly largura: number;
  readonly altura: number;
}

/** Tamanho do documento que se quer encaixar, e a folga em volta dele. */
const PAPEL_LARGURA = 270;
const PAPEL_ALTURA = 340;
const FOLGA = 20;
const PASSO = 90;

/**
 * Um espaço livre **dentro** da região que o quadro já ocupa — o que "Ver tudo" enquadra. O servidor
 * não sabe o que cada pessoa está vendo. `null` quando nada cabe; quadro vazio usa a origem.
 */
export function escolherAreaLivre(ocupados: readonly AreaOcupada[]): Ponto | null {
  if (ocupados.length === 0) {
    return { posicaoX: 0, posicaoY: 0 };
  }
  const minX = Math.min(...ocupados.map((area) => area.posicaoX));
  const minY = Math.min(...ocupados.map((area) => area.posicaoY));
  const maxX = Math.max(...ocupados.map((area) => area.posicaoX + area.largura));
  const maxY = Math.max(...ocupados.map((area) => area.posicaoY + area.altura));
  for (let posicaoY = minY; posicaoY + PAPEL_ALTURA <= maxY; posicaoY += PASSO) {
    for (let posicaoX = minX; posicaoX + PAPEL_LARGURA <= maxX; posicaoX += PASSO) {
      const coberto = ocupados.some(
        (area) =>
          posicaoX < area.posicaoX + area.largura + FOLGA &&
          posicaoX + PAPEL_LARGURA + FOLGA > area.posicaoX &&
          posicaoY < area.posicaoY + area.altura + FOLGA &&
          posicaoY + PAPEL_ALTURA + FOLGA > area.posicaoY,
      );
      if (!coberto) {
        return { posicaoX, posicaoY };
      }
    }
  }
  return null;
}

/** A primeira casa livre da grade, lendo linha por linha. */
export function escolherCasaDaGrade(zona: Ponto, lugares: readonly Ponto[]): Ponto {
  for (let indice = 0; ; indice += 1) {
    const casa = {
      posicaoX: zona.posicaoX + (indice % COLUNAS) * PASSO_X,
      posicaoY: zona.posicaoY + RECUO_Y + Math.floor(indice / COLUNAS) * PASSO_Y,
    };
    const ocupada = lugares.some(
      (lugar) =>
        Math.abs(lugar.posicaoX - casa.posicaoX) < PASSO_X / 2 &&
        Math.abs(lugar.posicaoY - casa.posicaoY) < PASSO_Y / 2,
    );
    if (!ocupada) {
      return casa;
    }
  }
}
