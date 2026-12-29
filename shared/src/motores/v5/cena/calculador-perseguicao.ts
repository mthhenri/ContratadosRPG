import { RitmoPerseguicaoEnum } from "../enums";
import { DISTANCIA_ESCONDER, RITMOS } from "./perseguicao.dados";

// O caminho até a saída. As casas contam de 1 até a última, e 0 é antes da primeira.
export interface Trilha {
    readonly ultimaCasa: number;
    readonly casasMedo?: readonly number[];
}

// O teste da vez de um agente.
export interface VezAgente {
    readonly ritmo: RitmoPerseguicaoEnum;
    readonly passou: boolean;
    readonly critico?: boolean;

    // A próxima casa é de Medo, e o teste foi o Teste de Medo.
    readonly dianteMedo?: boolean;

    readonly segundoFolego?: boolean;

    // Casas do Empurrão e da Formação Tática.
    readonly extras?: number;
}

// Quem anda um número fixo de casas: quem persegue, na Fuga, ou a presa, na Caça.
export interface Passo {
    readonly posicao: number;
    readonly passo: number;

    // Quantos agentes passaram no Atrapalhar nesta rodada.
    readonly atrapalharam?: number;
}

// Quem persegue o grupo, na Fuga.
export interface Perseguidor extends Passo {
    // As casas de quem ainda foge, sem os escondidos.
    readonly agentes: readonly number[];
}

// Alguém num esconderijo.
export interface Esconderijo {
    readonly posicao: number;
    readonly perseguidor: number;

    // Chegou nesta mesma vez: só o Gatuno se esconde.
    readonly acabouChegar?: boolean;
    readonly gatuno?: boolean;
}

// Onde alguém parou.
export interface Parada {
    readonly posicao: number;
    readonly escapou: boolean;
}

// Calcula onde cada um para numa trilha.
//
// Livro: "Cena de Perseguição".
export class CalculadorPerseguicao {
    constructor(private readonly trilha: Trilha) {}

    /**
     * Ninguém passa direto por uma casa de Medo: o agente para na anterior, a menos que tenha
     * vencido o Medo da próxima. Passar da última casa é escapar.
     */
    andarAgente(posicao: number, casas: number, venceuMedo = false): Parada {
        const { casasMedo = [], ultimaCasa } = this.trilha;

        const destino = Math.min(ultimaCasa + 1, posicao + casas);

        // Quem venceu o Medo da próxima casa só é barrado a partir da seguinte.
        const primeiraBarrada = posicao + (venceuMedo ? 2 : 1);
        const barreira = Math.min(...casasMedo.filter((casa) => casa >= primeiraBarrada));

        return this.parar(Math.min(destino, barreira - 1));
    }

    /** Na Caça, a presa anda o passo dela no começo da rodada. */
    andarPresa(presa: Passo): Parada {
        return this.parar(calcularAlcancada(presa));
    }

    private parar(posicao: number): Parada {
        return { posicao, escapou: posicao > this.trilha.ultimaCasa };
    }
}

/**
 * Casas da vez = as do ritmo + 1 no crítico + as que os aliados dão. Diante do Medo, quem falha não
 * anda.
 */
export function contarCasas(vez: VezAgente): number {
    const { critico, dianteMedo, extras = 0, passou, ritmo, segundoFolego } = vez;
    const { falha, sucesso } = RITMOS[ritmo];

    if (passou) return sucesso + (critico ? 1 : 0) + extras;
    if (dianteMedo) return 0;

    // O Segundo Fôlego anda 1 casa no lugar de 0, só no Desesperado.
    const segurou = segundoFolego && ritmo === RitmoPerseguicaoEnum.DESESPERADO;

    return (segurou ? 1 : falha) + extras;
}

/** Quem persegue anda até o passo dele e para na casa do primeiro que alcançar. */
export function avancarPerseguidor(
    perseguidor: Perseguidor,
): { readonly posicao: number; readonly alcancou: boolean } {
    const limite = calcularAlcancada(perseguidor);
    const alcancados = perseguidor.agentes
        .filter((casa) => casa >= perseguidor.posicao && casa <= limite);

    if (alcancados.length === 0) return { posicao: limite, alcancou: false };

    return { posicao: Math.min(...alcancados), alcancou: true };
}

/** Dá para se esconder com quem persegue a 2 casas ou mais. */
export function podeEsconder(esconderijo: Esconderijo): boolean {
    const { acabouChegar, gatuno, perseguidor, posicao } = esconderijo;

    if (posicao - perseguidor < DISTANCIA_ESCONDER) return false;

    return !acabouChegar || Boolean(gatuno);
}

/** Casa alcançada = posição + passo − 1 para cada um que atrapalhou. */
function calcularAlcancada({ atrapalharam = 0, passo, posicao }: Passo): number {
    return posicao + Math.max(0, passo - atrapalharam);
}
