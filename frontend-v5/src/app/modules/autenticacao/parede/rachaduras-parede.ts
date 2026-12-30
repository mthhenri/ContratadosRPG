import type { CaixaParede } from './medidas-parede';

// Desenha todas as rachaduras da parede de uma vez, numa imagem só.
//
// A cor de cada traço não é para ver, é um recado para o desenho:
//   vermelho = em que leva ela abre;
//   verde    = quanto do caminho já andou, para ela abrir do começo para a ponta.

export const LEVAS = 8;

const LADO_IMAGEM = 2048;
const ULTIMA_LEVA = LEVAS - 1;
const VOLTA_INTEIRA = Math.PI * 2;

// Um lugar da rachadura por onde o sangue pode escorrer.
export interface PontoRachadura {
  x: number;
  y: number;
  largura: number;
  leva: number;
  // Parte do caminho em que ele está, de 0 a 1.
  caminho: number;
}

interface Ramo {
  x: number;
  y: number;
  direcao: number;
  largura: number;
  leva: number;
  comprimento: number;
  // 0 é o tronco. O galho de um galho não solta outro.
  nivel: number;
}

// Uma rachadura em estrela, com vários ramos saindo do mesmo lugar.
interface Estrela {
  x: number;
  y: number;
  ramos: number;
  largura: number;
  leva: number;
  comprimento: number;
  giro: number;
}

export class DesenhistaRachaduras {
  readonly imagem = document.createElement('canvas');
  readonly pontos: PontoRachadura[] = [];

  private readonly pincel: CanvasRenderingContext2D;
  // Semente fixa: a parede racha sempre nos mesmos lugares.
  private readonly sortear = criarSorteio(17);

  constructor(
    private readonly largura: number,
    private readonly altura: number,
  ) {
    this.imagem.width = LADO_IMAGEM;
    this.imagem.height = LADO_IMAGEM;

    this.pincel = this.imagem.getContext('2d')!;
    this.pincel.scale(LADO_IMAGEM / largura, LADO_IMAGEM / altura);
    this.pincel.lineCap = 'round';
  }

  /** No computador, as primeiras abrem longe, nos furos da parede. No celular, nas beiradas. */
  desenharLonge(estrelas: Estrela[]): void {
    for (const estrela of estrelas) {
      for (let numero = 0; numero < estrela.ramos; numero++) {
        this.desenharRamo({
          x: estrela.x,
          y: estrela.y,
          direcao: estrela.giro + ((numero + this.sortear() * 0.6) / estrela.ramos) * VOLTA_INTEIRA,
          largura: estrela.largura * this.variar(0.7, 1.2),
          leva: estrela.leva + (numero > estrela.ramos / 2 ? 1 : 0),
          comprimento: estrela.comprimento * this.variar(0.6, 1.2),
          nivel: 0,
        });
      }
    }
  }

  /** As outras saem do emblema para todos os lados. */
  desenharEmVolta(emblema: CaixaParede, grande: boolean): void {
    const levas = grande ? [4, 2, 5, 3, 6, 4, 2, 5, 3, 6] : [4, 2, 5, 3, 6, 4, 2, 5];
    const diagonal = Math.hypot(this.largura, this.altura);

    levas.forEach((leva, numero) => {
      const direcao = ((numero + this.variar(0.15, 0.85)) / levas.length) * VOLTA_INTEIRA;

      this.desenharRamo({
        x: emblema.x + emblema.largura / 2 + Math.cos(direcao) * emblema.largura * 0.46,
        y: emblema.y + emblema.altura / 2 + Math.sin(direcao) * emblema.largura * 0.44,
        direcao,
        largura: grande ? this.variar(3.4, 6) : this.variar(2.8, 4.4),
        leva,
        comprimento: this.variar(0.5, 1) * diagonal * (grande ? 0.42 : 0.3),
        nivel: 0,
      });
    });
  }

  /** Um ramo é uma fila de pedaços curtos e tortos, que afina e solta galhos. */
  private desenharRamo(ramo: Ramo): void {
    const tronco = ramo.nivel === 0;
    const pedacos = [{ x: ramo.x, y: ramo.y, largura: ramo.largura }];
    const galhos: Ramo[] = [];

    let { x, y, largura } = ramo;
    let andou = 0;

    while (andou < ramo.comprimento && largura > 0.35) {
      const passo = (tronco ? 8 : 5) + this.sortear() * this.sortear() * (tronco ? 44 : 26);
      const direcao = ramo.direcao + (this.sortear() - 0.5) * (tronco ? 1.25 : 1.5);

      x += Math.cos(direcao) * passo;
      y += Math.sin(direcao) * passo;
      andou += passo;
      pedacos.push({ x, y, largura: largura * this.variar(0.45, 1.2) });
      largura *= tronco ? 0.966 : 0.955;

      const soltaGalho = this.sortear() < (tronco ? 0.2 : 0.07);
      if (pedacos.length <= 3 || ramo.nivel >= 2 || !soltaGalho) continue;

      galhos.push({
        x,
        y,
        direcao: direcao + (this.sortear() < 0.5 ? -1 : 1) * this.variar(0.45, 1.2),
        largura: largura * 0.68,
        leva: Math.min(ULTIMA_LEVA, ramo.leva + 1 + Math.floor(this.sortear() * 2)),
        comprimento: ramo.comprimento * this.variar(0.18, 0.52),
        nivel: ramo.nivel + 1,
      });
    }

    this.tracarPedacos(pedacos, andou, ramo.leva);
    galhos.forEach((galho) => this.desenharRamo(galho));
  }

  private tracarPedacos(
    pedacos: { x: number; y: number; largura: number }[],
    comprimento: number,
    leva: number,
  ): void {
    let andou = 0;

    for (let numero = 1; numero < pedacos.length; numero++) {
      const antes = pedacos[numero - 1];
      const agora = pedacos[numero];

      andou += Math.hypot(agora.x - antes.x, agora.y - antes.y);
      const caminho = Math.min(1, andou / comprimento);

      this.pincel.strokeStyle = `rgb(${leva * 25.5}, ${caminho * 255}, 0)`;
      this.pincel.lineWidth = agora.largura;
      this.pincel.beginPath();
      this.pincel.moveTo(antes.x, antes.y);
      this.pincel.lineTo(agora.x, agora.y);
      this.pincel.stroke();

      // O sangue sai do meio da rachadura, e só de onde ela é larga o bastante para se ver.
      const noMeio = numero > 1 && numero < pedacos.length * 0.7;
      if (noMeio && agora.largura > 1.3 && this.sortear() < 0.24) {
        this.pontos.push({ ...agora, leva, caminho });
      }
    }
  }

  private variar(menor: number, maior: number): number {
    return menor + this.sortear() * (maior - menor);
  }
}

/** Sorteio que dá sempre a mesma sequência para a mesma semente. */
export function criarSorteio(semente: number): () => number {
  let estado = semente;

  return () => {
    estado = (estado + 0x6d2b79f5) | 0;

    let valor = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor;

    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}
