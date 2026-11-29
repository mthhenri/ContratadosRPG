/**
 * Geometria do mural (`quadro-02`): vista (pan/zoom), alfinete, curva do fio e enquadramento. Tudo
 * puro — o mural só converte eventos de ponteiro em chamadas daqui.
 *
 * "Mundo" é o plano do quadro (as posições gravadas); "tela" são pixels relativos ao canto do
 * mural.
 */

export interface Ponto {
  readonly x: number;
  readonly y: number;
}

export interface Retangulo {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

/** Para onde a vista aponta: deslocamento em pixels de tela e escala. */
export interface Vista {
  readonly x: number;
  readonly y: number;
  readonly escala: number;
}

/** Mínimo do `design.md` (para o "Ver tudo" caber em quadros grandes), máximo do protótipo. */
export const ESCALA_MINIMA = 0.12;
export const ESCALA_MAXIMA = 2;
/** "Ver tudo" não amplia além disto — um quadro com dois itens não vira um cartaz. */
export const ESCALA_ENQUADRADA_MAXIMA = 1.1;

/** Distância (em pixels de tela) a partir da qual um gesto vira arrasto. */
export const LIMIAR_ARRASTO_MOUSE = 4;
export const LIMIAR_ARRASTO_TOQUE = 9;

/** O alfinete fica no topo central do papel; o papel gira em torno dele, então ele não se move. */
export const ALFINETE_RECUO_Y = 12;

export function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor));
}

export function pontoDoAlfinete(posicaoX: number, posicaoY: number, largura: number): Ponto {
  return { x: posicaoX + largura / 2, y: posicaoY + ALFINETE_RECUO_Y };
}

export function paraMundo(vista: Vista, tela: Ponto): Ponto {
  return { x: (tela.x - vista.x) / vista.escala, y: (tela.y - vista.y) / vista.escala };
}

export function paraTela(vista: Vista, mundo: Ponto): Ponto {
  return { x: mundo.x * vista.escala + vista.x, y: mundo.y * vista.escala + vista.y };
}

/** Muda a escala mantendo parado o ponto de tela `centro` (cursor ou meio da pinça). */
export function ampliarNoPonto(vista: Vista, centro: Ponto, fator: number): Vista {
  const escala = limitar(vista.escala * fator, ESCALA_MINIMA, ESCALA_MAXIMA);
  const razao = escala / vista.escala;
  return {
    escala,
    x: centro.x - (centro.x - vista.x) * razao,
    y: centro.y - (centro.y - vista.y) * razao,
  };
}

export interface CurvaDoFio {
  /** Atributo `d` do `<path>`. */
  readonly caminho: string;
  /** Meio da curva, onde fica a etiqueta. */
  readonly meio: Ponto;
}

/** Curva quadrática de alfinete a alfinete, com caída proporcional à distância. */
export function curvaDoFio(origem: Ponto, destino: Ponto): CurvaDoFio {
  const distancia = Math.hypot(destino.x - origem.x, destino.y - origem.y);
  const controle = {
    x: (origem.x + destino.x) / 2,
    y: (origem.y + destino.y) / 2 + Math.min(170, distancia * 0.2),
  };
  const numero = (valor: number): string => String(Math.round(valor * 10) / 10);
  return {
    caminho:
      `M${numero(origem.x)} ${numero(origem.y)} ` +
      `Q${numero(controle.x)} ${numero(controle.y)} ${numero(destino.x)} ${numero(destino.y)}`,
    meio: {
      x: (origem.x + 2 * controle.x + destino.x) / 4,
      y: (origem.y + 2 * controle.y + destino.y) / 4,
    },
  };
}

/** A vista que mostra todas as caixas, com folga; `null` quando não há o que enquadrar. */
export function enquadrar(
  caixas: readonly Retangulo[],
  area: { readonly largura: number; readonly altura: number },
  folga = 40,
): Vista | null {
  if (caixas.length === 0 || area.largura <= 0 || area.altura <= 0) return null;
  const x0 = Math.min(...caixas.map((caixa) => caixa.x));
  const y0 = Math.min(...caixas.map((caixa) => caixa.y));
  const x1 = Math.max(...caixas.map((caixa) => caixa.x + caixa.largura));
  const y1 = Math.max(...caixas.map((caixa) => caixa.y + caixa.altura));
  const largura = Math.max(1, x1 - x0);
  const altura = Math.max(1, y1 - y0);
  const util = {
    largura: Math.max(1, area.largura - folga * 2),
    altura: Math.max(1, area.altura - folga * 2),
  };
  const escala = limitar(
    Math.min(util.largura / largura, util.altura / altura),
    ESCALA_MINIMA,
    ESCALA_ENQUADRADA_MAXIMA,
  );
  return {
    escala,
    x: (area.largura - largura * escala) / 2 - x0 * escala,
    y: (area.altura - altura * escala) / 2 - y0 * escala,
  };
}

/** A vista, na escala atual, com o ponto de mundo no meio da área. */
export function centralizar(
  vista: Vista,
  mundo: Ponto,
  area: { readonly largura: number; readonly altura: number },
): Vista {
  return {
    escala: vista.escala,
    x: area.largura / 2 - mundo.x * vista.escala,
    y: area.altura / 2 - mundo.y * vista.escala,
  };
}

export function passouDoLimiar(inicio: Ponto, atual: Ponto, toque: boolean): boolean {
  return (
    Math.hypot(atual.x - inicio.x, atual.y - inicio.y) >
    (toque ? LIMIAR_ARRASTO_TOQUE : LIMIAR_ARRASTO_MOUSE)
  );
}
