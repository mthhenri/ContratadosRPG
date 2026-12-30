// Onde cada coisa está na parede, em pixels da página.

export interface CaixaParede {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface MedidasParede {
  largura: number;
  altura: number;
  emblema: CaixaParede;
  nome: CaixaParede;
}

// A partir desta largura a parede tem os furos do concreto à vista.
const LARGURA_GRANDE = 820;

// A foto do concreto foi feita para uma tela deste tamanho.
const LARGURA_FOTO = 1920;
const ALTURA_FOTO = 1080;

export function ehGrande(medidas: MedidasParede): boolean {
  return medidas.largura >= LARGURA_GRANDE;
}

/** Leva um ponto da foto do concreto para a página. A foto cobre a tela e fica no centro. */
export function acharFuro(medidas: MedidasParede, x: number, y: number): { x: number; y: number } {
  const escala = Math.max(medidas.largura / LARGURA_FOTO, medidas.altura / ALTURA_FOTO);

  return { x: medidas.largura / 2 + (x - LARGURA_FOTO / 2) * escala, y: y * escala };
}
