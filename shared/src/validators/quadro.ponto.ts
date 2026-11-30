/**
 * Conversão entre um ponto da foto, normalizado de 0 a 1, e a posição dele numa imagem desenhada em
 * qualquer tamanho. A âncora guarda só o normalizado: por isso o ponto fica no mesmo lugar ao mover
 * a foto, dar zoom ou mudar a largura.
 */

/** Onde a imagem está desenhada, na unidade de quem chama (pixels de tela ou do quadro). */
export interface QuadroCaixaDaImagem {
  readonly esquerda: number;
  readonly topo: number;
  readonly largura: number;
  readonly altura: number;
}

export interface QuadroPosicao {
  readonly x: number;
  readonly y: number;
}

/** Quatro casas: um décimo de milésimo da imagem, abaixo de um pixel em qualquer foto aceita. */
export function limitarFracao(valor: number): number {
  return Math.round(Math.max(0, Math.min(1, valor)) * 10_000) / 10_000;
}

/** De uma posição (um clique) para o ponto normalizado; fora da imagem, encosta na borda. */
export function normalizarPonto(posicao: QuadroPosicao, caixa: QuadroCaixaDaImagem): QuadroPosicao {
  const fracao = (valor: number, tamanho: number): number =>
    tamanho > 0 ? limitarFracao(valor / tamanho) : 0;
  return {
    x: fracao(posicao.x - caixa.esquerda, caixa.largura),
    y: fracao(posicao.y - caixa.topo, caixa.altura),
  };
}

/** Do ponto normalizado para a posição na imagem desenhada. */
export function posicionarPonto(ponto: QuadroPosicao, caixa: QuadroCaixaDaImagem): QuadroPosicao {
  return {
    x: caixa.esquerda + ponto.x * caixa.largura,
    y: caixa.topo + ponto.y * caixa.altura,
  };
}
