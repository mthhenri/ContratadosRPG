// Transforma uma foto em pontos de impressão, no aparelho de quem abriu. Devolve uma máscara, para ser
// pintada com a cor da ficha. Mesma conta da cópia aprovada (`js/reticula.js`).

const GRAUS = (22.5 * Math.PI) / 180;
const [COSSENO, SENO] = [Math.cos(GRAUS), Math.sin(GRAUS)];
const LARGURA = 660;
const PASSO = 7.8;
const feitas = new Map<string, Promise<string>>();

/** Falha quando a imagem não abre ou quando o servidor dela não deixa ler os pixels. */
export function gerarReticula(url: string): Promise<string> {
  let feita = feitas.get(url);
  if (!feita) {
    feita = abrirImagem(url).then(pontilhar);
    feitas.set(url, feita);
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

function pontilhar(imagem: HTMLImageElement): string {
  const { naturalWidth: largura, naturalHeight: altura } = imagem;
  const recorte = altura > largura * 1.41 ? largura : Math.min(largura, altura / 1.05);
  const alto = Math.min(altura, recorte * 1.41);
  const tela = document.createElement("canvas");
  tela.width = LARGURA;
  tela.height = Math.round((LARGURA * alto) / recorte);
  const pincel = tela.getContext("2d", { willReadFrequently: true })!;
  pincel.fillRect(0, 0, tela.width, tela.height);
  pincel.drawImage(
    imagem, (largura - recorte) / 2, 0, recorte, alto, 0, 0, tela.width, tela.height,
  );
  const dados = pincel.getImageData(0, 0, tela.width, tela.height);
  const pixels = dados.data;
  const luz = new Float32Array(tela.width * tela.height);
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
  for (let y = 0, i = 0; y < tela.height; y++) {
    for (let x = 0; x < tela.width; x++, i++) {
      const valor = Math.min(1, Math.max(0, (luz[i] - piso) / faixa)) ** gama;
      const u = ((x * COSSENO + y * SENO) / PASSO) * 2 * Math.PI;
      const v = ((y * COSSENO - x * SENO) / PASSO) * 2 * Math.PI;
      const onda = (Math.cos(u) + Math.cos(v)) / 2;
      pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = 255;
      pixels[i * 4 + 3] = valor < 0.015
        ? 0 : Math.max(0, Math.min(1, ((onda - 1 + 2 * valor) * PASSO) / 3.2 + 0.5)) * 255;
    }
  }
  pincel.putImageData(dados, 0, 0);
  return tela.toDataURL("image/webp", 0.5);
}
