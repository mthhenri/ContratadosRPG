import { dividirParaBaixo } from "../comum";
import { JeitoCacaEnum } from "../enums";
import { PASSOS_CRIATURA, type PassoAlternado } from "./caca.dados";

// A criatura numa Cena de Perseguição.
export interface Cacadora {
    readonly jeito: JeitoCacaEnum;

    // Em metros.
    readonly deslocamento: number;
}

// O que aconteceu até o turno dela.
export interface RodadaCaca {
    // A primeira é 1.
    readonly numero: number;

    // O 1D6 da Emboscadora.
    readonly dado?: number;

    // Agentes que correram no Desesperado nesta rodada, para a Atraída pelo Ruído.
    readonly desesperados?: number;

    // Na rodada anterior, a Faminta derrubou alguém ou a criatura soltou quem alcançou.
    readonly parada?: boolean;
}

// Calcula quantas casas a criatura anda numa perseguição. Quem ela alcança está no
// `avancarPerseguidor`.
//
// Guia: "Jeito de Caçar" e "Passo das Criaturas".
export class CalculadorCaca {
    constructor(private readonly criatura: Cacadora) {}

    /** Passo = o do deslocamento, mudado pelo Jeito de caçar. Nunca abaixo de 0. */
    calcularPasso(rodada: RodadaCaca): number {
        if (rodada.parada) return 0;

        const passo = escolherPasso(obterPassoCriatura(this.criatura.deslocamento), rodada.numero);

        return Math.max(0, this.aplicarJeito(passo, rodada));
    }

    /** A Cercadora leva a saída 1 casa para mais longe a cada 2 rodadas. */
    contarCasasSaida(rodada: number): number {
        return this.criatura.jeito === JeitoCacaEnum.CERCADORA ? dividirParaBaixo(rodada, 2) : 0;
    }

    /** As casas que ela ataca ao parar. O Enxame também pega a seguinte. */
    listarCasasAtacadas(posicao: number): readonly number[] {
        return this.criatura.jeito === JeitoCacaEnum.ENXAME ? [posicao, posicao + 1] : [posicao];
    }

    /** O rastro da Persistente: 1D100 a mais na primeira Busca de uma Cena Furtiva. */
    contarDadosRastro(): number {
        return this.criatura.jeito === JeitoCacaEnum.PERSISTENTE ? 1 : 0;
    }

    private aplicarJeito(passo: number, rodada: RodadaCaca): number {
        const { dado, desesperados = 0, numero } = rodada;

        switch (this.criatura.jeito) {
            // Começa com passo − 1 e ganha 1 por rodada, até passo + 2.
            case JeitoCacaEnum.FRENETICA: return passo + Math.min(2, numero - 2);

            case JeitoCacaEnum.FAMINTA: return passo + 1;
            case JeitoCacaEnum.EMBOSCADORA: return emboscar(passo, dado);

            // Não anda na primeira rodada e salta na segunda.
            case JeitoCacaEnum.BRINCALHONA:
                if (numero === 1) return 0;

                return numero === 2 ? passo + 2 : passo;

            case JeitoCacaEnum.ATRAIDA_PELO_RUIDO: return passo - 1 + desesperados;
            default: return passo;
        }
    }
}

/** O passo de um deslocamento, em casas. */
export function obterPassoCriatura(deslocamento: number): PassoAlternado {
    const linha = PASSOS_CRIATURA.find(({ metros }) => deslocamento <= metros);

    return (linha ?? PASSOS_CRIATURA[PASSOS_CRIATURA.length - 1]).passo;
}

/** O passo da rodada: o primeiro nas ímpares, e o segundo nas pares. */
function escolherPasso([impar, par]: PassoAlternado, rodada: number): number {
    return rodada % 2 === 1 ? impar : par;
}

/** Com 1 ou 2, ela some. Com 6, reaparece à frente. Sem o dado, anda o passo. */
function emboscar(passo: number, dado?: number): number {
    if (dado === undefined) return passo;
    if (dado <= 2) return 0;

    return dado === 6 ? passo + 2 : passo;
}
