// O que acontece com a parede do login, e quando.
//
// A volta inteira: calma, rachaduras, sangue no emblema, sangue no nome, tudo coberto, apagão e
// calma de novo. Aqui só tem tempo e número. Quem desenha é o PintorParede.

// Quanto a calma dura. É sorteado a cada volta, para ninguém saber quando começa. A primeira é mais
// curta, para quem acabou de chegar na tela ver o efeito.
const PRIMEIRA_CALMA = { menor: 5, maior: 30 };
const CALMA = { menor: 10, maior: 60 };

// Os tempos abaixo são em segundos, contados da primeira rachadura.
const RACHADURAS = [0, 3.5, 6.5, 9, 11.4, 13.4, 15.2, 17] as const;
const SANGUE_EMBLEMA = { comeca: 16, termina: 27 };
const SANGUE_NOME = { comeca: 26, termina: 34 };
const APAGA = 44;
const TERMINA = 45.8;

// Antes da primeira rachadura não aconteceu nada.
const ANTES = -1;

// O segundo em que a parede fica parada para quem pediu menos movimento.
const SEGUNDO_PARADO = 3;

// Um instante da parede, com tudo que o desenho precisa saber.
export interface InstanteParede {
  // Relógio que nunca volta. Move a poeira e a lâmpada.
  tempo: number;
  // Segundos desde a primeira rachadura, ou -1 na calma.
  evento: number;
  // Há quantos segundos cada leva de rachaduras abriu. Zero é fechada.
  aberturas: number[];
  // Quanto do emblema e do nome o sangue já cobriu, de 0 a 1.
  sangueEmblema: number;
  sangueNome: number;
  // Força da luz, perto de 1.
  forca: number;
  // Tremida da lâmpada quando uma leva de rachaduras abre.
  tremida: number;
  // De 0, aceso, a 1, tudo apagado.
  escuro: number;
}

export class RoteiroParede {
  private tempo = 0;
  private segundosVolta = 0;
  private primeiraVolta = true;
  private calma: number;

  constructor(private readonly sortear: () => number = Math.random) {
    this.calma = this.sortearCalma(PRIMEIRA_CALMA);
  }

  /** Anda o relógio e diz como a parede está agora. */
  avancar(segundos: number): InstanteParede {
    this.tempo += segundos;
    this.segundosVolta += segundos;

    if (this.segundosVolta - this.calma >= TERMINA) this.recomecar();

    const emCalma = this.segundosVolta < this.calma;
    const evento = emCalma ? ANTES : this.segundosVolta - this.calma;

    // A luz só volta do apagão a partir da segunda volta.
    const acendendo = this.primeiraVolta ? 1 : calcularAcendimento(this.segundosVolta);

    return montarInstante(this.tempo, evento, acendendo);
  }

  /** A parede parada na luz branca. */
  parar(): InstanteParede {
    return montarInstante(SEGUNDO_PARADO, ANTES, 1);
  }

  /** A parede num segundo escolhido do evento, para conferir o desenho sem esperar o sorteio. */
  mostrarEvento(evento: number): InstanteParede {
    return montarInstante(evento + CALMA.menor, evento, 1);
  }

  private recomecar(): void {
    this.segundosVolta = 0;
    this.primeiraVolta = false;
    this.calma = this.sortearCalma(CALMA);
  }

  private sortearCalma({ menor, maior }: { menor: number; maior: number }): number {
    return menor + this.sortear() * (maior - menor);
  }
}

/** Quando cada leva de rachaduras abre, contado da primeira. */
export function calcularInicioRachadura(leva: number): number {
  return RACHADURAS[leva];
}

/** Sobe de 0 a 1 entre dois pontos, começando e terminando devagar. */
export function suavizar(inicio: number, fim: number, valor: number): number {
  const parte = limitar((valor - inicio) / (fim - inicio));

  return parte * parte * (3 - 2 * parte);
}

function limitar(valor: number): number {
  return Math.min(1, Math.max(0, valor));
}

function montarInstante(tempo: number, evento: number, aceso: number): InstanteParede {
  // A lâmpada nunca fica parada: a força varia bem pouco, como luz antiga.
  let forca = 0.95 + 0.05 * Math.sin(tempo * 0.7) * Math.sin(tempo * 0.31);
  let tremida = 0;

  // Cada leva que abre derruba a luz por um instante. As levas ficam a mais de 1,5 segundo uma da
  // outra de propósito: piscar rápido faz mal a quem tem epilepsia fotossensível.
  for (const inicio of RACHADURAS) {
    const passou = evento - inicio;
    if (passou <= 0 || passou > 1.2) continue;

    tremida += Math.exp(-passou * 5) * Math.sin(passou * 26);
    forca *= 1 - 0.34 * Math.exp(-passou * 7);
  }

  // Com tudo coberto, a luz respira devagar.
  const coberto = suavizar(SANGUE_NOME.termina, SANGUE_NOME.termina + 2, evento);
  forca *= 1 - coberto * (0.1 + 0.1 * Math.sin((evento - SANGUE_NOME.termina) * 1.5));

  return {
    tempo,
    evento,
    aberturas: RACHADURAS.map((inicio) => Math.max(0, evento - inicio)),
    sangueEmblema: calcularCobertura(SANGUE_EMBLEMA, evento),
    sangueNome: calcularCobertura(SANGUE_NOME, evento),
    forca,
    tremida,
    escuro: evento > APAGA ? 1 : 1 - aceso,
  };
}

function calcularCobertura(trecho: { comeca: number; termina: number }, evento: number): number {
  return limitar((evento - trecho.comeca) / (trecho.termina - trecho.comeca));
}

/** A luz volta com uma piscada fraca e depois acende de vez. */
function calcularAcendimento(segundos: number): number {
  const piscada = 0.5 * suavizar(0.05, 0.1, segundos) * (1 - suavizar(0.16, 0.24, segundos));

  return Math.max(piscada, suavizar(0.55, 1.1, segundos));
}
