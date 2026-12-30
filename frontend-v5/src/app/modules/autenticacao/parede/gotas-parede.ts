import { acharFuro, ehGrande, type MedidasParede } from './medidas-parede';
import { criarSorteio, type PontoRachadura } from './rachaduras-parede';
import { calcularInicioRachadura, suavizar } from './roteiro-parede';

// Os fios de sangue que escorrem. Cada um tem um lugar, uma hora para nascer e uma velocidade.

// O sombreador espera exatamente esta ordem: parede, emblema e nome.
export const GOTAS_PAREDE = 18;
const GOTAS_EMBLEMA = 5;
const GOTAS_NOME = 7;
export const GOTAS = GOTAS_PAREDE + GOTAS_EMBLEMA + GOTAS_NOME;

// O fio desce aos trancos: corre um pouco, para, corre de novo.
const TRECHO = 46;

interface Gota {
  x: number;
  y: number;
  largura: number;
  // Pixels por segundo.
  velocidade: number;
  // Segundo do evento em que ela aparece.
  nasce: number;
}

// Furos do concreto, na medida da foto. O sangue sai do pé de cada um.
const FUROS: Gota[] = [
  { x: 1510, y: 414, largura: 5, velocidade: 15, nasce: 2 },
  { x: 410, y: 154, largura: 5.4, velocidade: 17, nasce: 7 },
  { x: 230, y: 414, largura: 4.4, velocidade: 14, nasce: 10.5 },
  { x: 1690, y: 154, largura: 4.6, velocidade: 16, nasce: 12.5 },
  { x: 1690, y: 414, largura: 5.4, velocidade: 19, nasce: 15 },
  { x: 410, y: 714, largura: 4.4, velocidade: 15, nasce: 18 },
];

// No celular os furos não aparecem: o sangue desce da beirada de cima. O x vai de 0 a 1.
const BEIRADA: Gota[] = [
  { x: 0.93, y: -4, largura: 3.6, velocidade: 10, nasce: 2 },
  { x: 0.06, y: -4, largura: 3.4, velocidade: 11, nasce: 6 },
  { x: 0.84, y: -4, largura: 2.8, velocidade: 9, nasce: 10 },
  { x: 0.15, y: -4, largura: 2.8, velocidade: 12, nasce: 13 },
  { x: 0.97, y: -4, largura: 3, velocidade: 14, nasce: 16 },
  { x: 0.27, y: -4, largura: 2.4, velocidade: 9, nasce: 19 },
];

// Colunas do emblema e do nome de onde pinga, de 0 a 1 da largura.
export const COLUNAS_EMBLEMA = [0.24, 0.37, 0.52, 0.64, 0.79];
export const COLUNAS_NOME = [0.05, 0.19, 0.33, 0.46, 0.62, 0.78, 0.93];
const NASCEM_EMBLEMA = [22.6, 24, 23.2, 25, 22.2];

type Beira = { x: number; y: number } | null;

export class GotasParede {
  private readonly sortear = criarSorteio(11);
  private readonly gotas: (Gota | null)[];
  // Quatro números por gota: x, começo, ponta e largura.
  private readonly numeros = new Float32Array(GOTAS * 4);

  constructor(
    private readonly medidas: MedidasParede,
    rachaduras: PontoRachadura[],
    beirasEmblema: Beira[],
    beirasNome: Beira[],
  ) {
    const parede = [...this.criarNosFuros(), ...this.criarNasRachaduras(rachaduras)];

    // Faltou lugar para pingar? A vaga fica vazia, para o emblema e o nome não mudarem de lugar.
    const vazias = Array<null>(GOTAS_PAREDE - parede.length).fill(null);

    this.gotas = [
      ...parede,
      ...vazias,
      ...beirasEmblema.map((beira, numero) => this.criarNoEmblema(beira, numero)),
      ...beirasNome.map((beira) => this.criarNoNome(beira)),
    ];
  }

  /** Onde cada fio está neste segundo do evento, pronto para o sombreador. */
  calcularFios(evento: number): Float32Array {
    this.numeros.fill(0);

    this.gotas.forEach((gota, numero) => {
      if (!gota || evento <= gota.nasce) return;

      const idade = evento - gota.nasce;
      const caminho = Math.min(this.descer(idade * gota.velocidade), this.medidas.altura * 1.2);
      const largura = gota.largura * suavizar(0, 1.6, idade);

      this.numeros.set([gota.x, gota.y, gota.y + caminho, largura], numero * 4);
    });

    return this.numeros;
  }

  private descer(caminho: number): number {
    const trecho = Math.floor(caminho / TRECHO);

    return TRECHO * (trecho + suavizar(0.3, 1, caminho / TRECHO - trecho));
  }

  private criarNosFuros(): Gota[] {
    if (ehGrande(this.medidas)) {
      return FUROS.map((furo) => ({ ...furo, ...acharFuro(this.medidas, furo.x, furo.y) }));
    }

    return BEIRADA.map((gota) => ({ ...gota, x: gota.x * this.medidas.largura }));
  }

  /** Até duas por leva, espalhadas, para a parede sangrar inteira e não num canto só. */
  private criarNasRachaduras(rachaduras: PontoRachadura[]): Gota[] {
    const vagas = GOTAS_PAREDE - FUROS.length;
    const porLeva = new Map<number, number>();
    const escolhidas: Gota[] = [];

    const embaralhadas = rachaduras
      .map((ponto) => ({ ponto, ordem: ponto.leva + this.sortear() * 0.9 }))
      .sort((uma, outra) => uma.ordem - outra.ordem);

    for (const { ponto } of embaralhadas) {
      if (escolhidas.length === vagas) break;

      const daLeva = porLeva.get(ponto.leva) ?? 0;
      const longeDasOutras = escolhidas.every((gota) => Math.abs(gota.x - ponto.x) >= 14);
      if (daLeva === 2 || !longeDasOutras || ponto.y > this.medidas.altura * 0.86) continue;

      porLeva.set(ponto.leva, daLeva + 1);
      escolhidas.push({
        x: ponto.x,
        y: ponto.y,
        largura: Math.min(4, Math.max(1.9, ponto.largura * 0.95)),
        velocidade: 9 + this.sortear() * 13 + ponto.leva,
        // Espera a rachadura chegar até ali.
        nasce: calcularInicioRachadura(ponto.leva) + 0.8 + ponto.caminho * 2 + this.sortear() * 1.6,
      });
    }

    return escolhidas;
  }

  private criarNoEmblema(beira: Beira, numero: number): Gota | null {
    if (!beira) return null;

    return {
      x: beira.x,
      y: beira.y - 3,
      largura: (ehGrande(this.medidas) ? 4 : 3.4) + (numero % 2),
      velocidade: 15 + this.sortear() * 9,
      nasce: NASCEM_EMBLEMA[numero],
    };
  }

  private criarNoNome(beira: Beira): Gota | null {
    if (!beira) return null;

    return {
      x: beira.x,
      y: beira.y - 2,
      largura: 2.4 + this.sortear() * 1.8,
      velocidade: 5 + this.sortear() * 7,
      nasce: 30 + this.sortear() * 5,
    };
  }
}
