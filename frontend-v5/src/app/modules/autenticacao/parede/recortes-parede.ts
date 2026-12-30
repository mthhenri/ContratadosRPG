import type { CaixaParede, MedidasParede } from './medidas-parede';

// O emblema e o nome são recortes na parede. Aqui eles viram imagens, que o desenho usa como molde
// para saber por onde a luz passa e onde o sangue cobre.

// Folga em volta de cada recorte, para o brilho ter para onde ir. O PintorParede repete estes
// números no texto dos sombreadores.
export const FOLGA_EMBLEMA = 0.15;
export const FOLGA_NOME = 24;

const LADO_EMBLEMA = 1024;
const LARGURA_NOME = 2048;
const ALTURA_NOME = 512;

// Acima disto o ponto conta como recorte. Vai de 0 a 255.
const OPACO = 128;

/** Desenha o emblema no meio de uma imagem quadrada. */
export function recortarEmblema(emblema: HTMLImageElement): HTMLCanvasElement {
  const { imagem, pincel } = criarImagem(LADO_EMBLEMA, LADO_EMBLEMA);
  const lado = LADO_EMBLEMA / (1 + FOLGA_EMBLEMA * 2);

  pincel.drawImage(emblema, lado * FOLGA_EMBLEMA, lado * FOLGA_EMBLEMA, lado, lado);

  return imagem;
}

/** Desenha o nome letra por letra, cada uma onde a página a colocou. */
export function recortarNome(elemento: HTMLElement, caixa: CaixaParede): HTMLCanvasElement {
  const { imagem, pincel } = criarImagem(LARGURA_NOME, ALTURA_NOME);
  const estilo = getComputedStyle(elemento);
  const texto = elemento.firstChild as Text;
  const trecho = document.createRange();

  trecho.selectNodeContents(elemento);
  const comeco = trecho.getBoundingClientRect().left;

  pincel.scale(
    LARGURA_NOME / (caixa.largura + FOLGA_NOME * 2),
    ALTURA_NOME / (caixa.altura + FOLGA_NOME * 2),
  );
  pincel.translate(FOLGA_NOME, FOLGA_NOME);
  pincel.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
  const linha = pincel.measureText('A').fontBoundingBoxAscent;

  for (let numero = 0; numero < texto.length; numero++) {
    trecho.setStart(texto, numero);
    trecho.setEnd(texto, numero + 1);
    pincel.fillText(texto.data[numero], trecho.getBoundingClientRect().left - comeco, linha);
  }

  return imagem;
}

/** A caixa só das letras, sem o espaço vazio que a fonte deixa em cima e embaixo. */
export function apararNome(imagem: HTMLCanvasElement, caixa: CaixaParede): CaixaParede {
  const pontos = imagem.getContext('2d')!.getImageData(0, 0, LARGURA_NOME, ALTURA_NOME).data;
  const escala = (caixa.altura + FOLGA_NOME * 2) / ALTURA_NOME;
  let cima = ALTURA_NOME;
  let baixo = 0;

  for (let ponto = 3; ponto < pontos.length; ponto += 16) {
    if (pontos[ponto] <= OPACO) continue;

    const linha = Math.floor(ponto / 4 / LARGURA_NOME);
    cima = Math.min(cima, linha);
    baixo = linha;
  }

  if (baixo <= cima) return caixa;

  return {
    ...caixa,
    y: caixa.y - FOLGA_NOME + cima * escala,
    altura: (baixo - cima) * escala,
  };
}

/** De onde o sangue pinga: o ponto mais baixo do emblema numa coluna, de 0 a 1 da largura dele. */
export function acharBeiraEmblema(
  imagem: HTMLCanvasElement,
  medidas: MedidasParede,
  coluna: number,
): { x: number; y: number } | null {
  const inteiro = 1 + FOLGA_EMBLEMA * 2;
  const baixo = acharBaixo(imagem, (coluna + FOLGA_EMBLEMA) / inteiro);
  if (baixo === null) return null;

  const { x, y, largura, altura } = medidas.emblema;

  return { x: x + coluna * largura, y: y + (baixo * inteiro - FOLGA_EMBLEMA) * altura };
}

/** O mesmo para o nome. Entre uma letra e outra não há de onde pingar. */
export function acharBeiraNome(
  imagem: HTMLCanvasElement,
  medidas: MedidasParede,
  coluna: number,
): { x: number; y: number } | null {
  const { x, y, largura, altura } = medidas.nome;
  const baixo = acharBaixo(
    imagem,
    (coluna * largura + FOLGA_NOME) / (largura + FOLGA_NOME * 2),
  );
  if (baixo === null) return null;

  return { x: x + coluna * largura, y: y - FOLGA_NOME + baixo * (altura + FOLGA_NOME * 2) };
}

function acharBaixo(imagem: HTMLCanvasElement, coluna: number): number | null {
  const x = Math.min(imagem.width - 1, Math.round(coluna * imagem.width));
  const pontos = imagem.getContext('2d')!.getImageData(x, 0, 1, imagem.height).data;

  for (let linha = imagem.height - 1; linha >= 0; linha--) {
    if (pontos[linha * 4 + 3] > OPACO) return linha / imagem.height;
  }

  return null;
}

function criarImagem(largura: number, altura: number) {
  const imagem = document.createElement('canvas');
  imagem.width = largura;
  imagem.height = altura;

  return { imagem, pincel: imagem.getContext('2d', { willReadFrequently: true })! };
}
