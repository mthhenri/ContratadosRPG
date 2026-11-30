/**
 * Grade da zona "Do Caderno": onde cai a página que nasce fora do quadro. Funções puras. A migration
 * `0044` usa as mesmas medidas.
 */

export const QUADRO_ZONA_DO_CADERNO = 'Do Caderno';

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
