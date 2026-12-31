// Transforma uma foto em pontos de impressão, no aparelho de quem abriu. Devolve uma máscara, para ser
// pintada com a cor da ficha. Mesma conta da cópia aprovada (`js/reticula.js`).

const GRAUS = (22.5 * Math.PI) / 180;
const [COSSENO, SENO] = [Math.cos(GRAUS), Math.sin(GRAUS)];
/** A faixa atrás do topo da ficha, no tamanho em que é desenhada. */
export const FUNDO = { largura: 1100, altura: 462, passo: 10 };
const feitas = new Map<string, Promise<string>>();

interface Recorte {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

/** A foto em pontos. Falha quando a imagem não abre ou o servidor não deixa ler os pixels. */
export function gerarReticula(url: string): Promise<string> {
  return guardar(url, async () => {
    const imagem = await abrirImagem(url);
    const { naturalWidth: largura, naturalHeight: altura } = imagem;
    const recorte = altura > largura * 1.41 ? largura : Math.min(largura, altura / 1.05);
    const alto = Math.min(altura, recorte * 1.41);
    const [w, h] = [660, Math.round((660 * alto) / recorte)];
    const area = { x: (largura - recorte) / 2, y: 0, largura: recorte, altura: alto };
    return pontilhar(lerLuz(imagem, area, w, h), w, h, 7.8);
  });
}

/**
 * A faixa de pontos atrás do topo, que some para a direita. Sai de uma tira da foto; sem foto, de
 * uma mancha lisa, para a ficha não perder o fundo.
 */
export function gerarFundo(url: string | null): Promise<string> {
  return guardar(`fundo:${url ?? ""}`, async () => {
    const { largura: w, altura: h, passo } = FUNDO;
    let luz: Float32Array;
    if (url) {
      const imagem = await abrirImagem(url);
      const { naturalWidth: largura, naturalHeight: altura } = imagem;
      const recorte = altura > largura * 1.41 ? largura : Math.min(largura, altura / 1.05);
      const tira = recorte * (h / w);
      const area = {
        x: (largura - recorte) / 2, y: Math.min(altura * 0.1, altura - tira),
        largura: recorte, altura: tira,
      };
      luz = lerLuz(imagem, area, w, h);
    } else {
      luz = Float32Array.from({ length: w * h }, (_, i) => {
        const [x, y] = [(i % w) / w, Math.floor(i / w) / h];
        return 0.45 + 0.2 * Math.sin(y * Math.PI) + 0.12 * Math.sin(x * 11 + y * 7);
      });
    }
    for (let i = 0; i < luz.length; i++) {
      luz[i] *= Math.min(1, Math.max(0, 1.15 - ((i % w) / w) * 1.15)) ** 0.8;
    }
    return pontilhar(luz, w, h, passo);
  });
}

function guardar(chave: string, fazer: () => Promise<string>): Promise<string> {
  let feita = feitas.get(chave);
  if (!feita) {
    feita = fazer();
    feitas.set(chave, feita);
  }
  return feita;
}

function abrirImagem(url: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rejeitar) => {
    const imagem = new Image();
    imagem.crossOrigin = "anonymous";
    imagem.onload = () => resolver(imagem);
    imagem.onerror = rejeitar;
    imagem.src = url;
  });
}

/** A claridade de cada ponto do recorte, de 0 a 1, já com o contraste puxado. */
function lerLuz(
  imagem: HTMLImageElement, area: Recorte, largura: number, altura: number,
): Float32Array {
  const pincel = criarTela(largura, altura).getContext("2d", { willReadFrequently: true })!;
  pincel.fillRect(0, 0, largura, altura);
  pincel.drawImage(
    imagem, area.x, area.y, area.largura, area.altura, 0, 0, largura, altura,
  );
  const pixels = pincel.getImageData(0, 0, largura, altura).data;
  const luz = new Float32Array(largura * altura);
  for (let i = 0; i < luz.length; i++) {
    luz[i] = (pixels[i * 4] * 0.3 + pixels[i * 4 + 1] * 0.59 + pixels[i * 4 + 2] * 0.11) / 255;
  }
  // Contraste: joga fora os 2% mais claros e mais escuros e puxa o meio da foto para o meio da escala.
  const ordenada = luz.filter((_, i) => i % 37 === 0).sort();
  const piso = ordenada[Math.floor(ordenada.length * 0.02)];
  const teto = Math.max(piso + 0.05, ordenada[Math.floor(ordenada.length * 0.98)]);
  const faixa = teto - piso;
  const meio = Math.min(0.8, Math.max(0.12, (ordenada[ordenada.length >> 1] - piso) / faixa));
  const gama = Math.min(1.25, Math.max(0.6, Math.log(0.42) / Math.log(meio)));
  return luz.map((valor) => Math.min(1, Math.max(0, (valor - piso) / faixa)) ** gama);
}

/** Quanto mais claro, maior o ponto. A máscara sai branca, com o desenho na transparência. */
function pontilhar(luz: Float32Array, largura: number, altura: number, passo: number): string {
  const tela = criarTela(largura, altura);
  const pincel = tela.getContext("2d")!;
  const dados = pincel.createImageData(largura, altura);
  const pixels = dados.data;
  for (let y = 0, i = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++, i++) {
      const valor = luz[i];
      const u = ((x * COSSENO + y * SENO) / passo) * 2 * Math.PI;
      const v = ((y * COSSENO - x * SENO) / passo) * 2 * Math.PI;
      const onda = (Math.cos(u) + Math.cos(v)) / 2;
      pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = 255;
      pixels[i * 4 + 3] = valor < 0.015
        ? 0 : Math.max(0, Math.min(1, ((onda - 1 + 2 * valor) * passo) / 3.2 + 0.5)) * 255;
    }
  }
  pincel.putImageData(dados, 0, 0);
  return tela.toDataURL("image/webp", 0.5);
}

function criarTela(largura: number, altura: number): HTMLCanvasElement {
  const tela = document.createElement("canvas");
  tela.width = largura;
  tela.height = altura;
  return tela;
}
