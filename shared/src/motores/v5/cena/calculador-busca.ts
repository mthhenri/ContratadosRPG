import { dividirParaBaixo } from "../comum";
import { RUIDO_POR_DADO } from "./furtiva.dados";

// A ameaça que procura o grupo.
export interface Ameaca {
    // O que cada acerto tira. Vem do `calcularPerdaAmeaca`.
    readonly perdaPorAcerto: number;

    // O grupo conseguiu Observar, e a perda por acerto cai até o fim da cena.
    readonly observada?: boolean;
}

// Quantos D100 ela rola, e o Ruído que fica para a próxima rodada.
export interface Busca {
    readonly dados: number;
    readonly sobra: number;
}

// Calcula o que a ameaça tira da Furtividade de um agente no fim da rodada.
//
// Livro: "A Busca" e "Manobras de Furtividade".
export class CalculadorBusca {
    constructor(private readonly ameaca: Ameaca) {}

    /** Perda por acerto. Observar a corta pela metade, para cima. */
    calcularPerdaAcerto(): number {
        const { observada, perdaPorAcerto } = this.ameaca;

        return observada ? Math.ceil(perdaPorAcerto / 2) : perdaPorAcerto;
    }

    /** Perda = acertos × perda por acerto. Prender o Fôlego corta a de um acerto, para baixo. */
    calcularPerda(acertos: number, comFolego = 0): number {
        const perda = this.calcularPerdaAcerto();
        const cortados = Math.min(acertos, comFolego);

        return (acertos - cortados) * perda + cortados * dividirParaBaixo(perda, 2);
    }
}

/** Perda por acerto = 4 + Sentidos da ameaça × 2. Guia: "Perda por Acerto". */
export function calcularPerdaAmeaca(sentidos: number): number {
    return 4 + sentidos * 2;
}

/** Dados da Busca = 1D100 + 1D100 a cada 3 de Ruído. O que sobra passa para a próxima rodada. */
export function calcularBusca(ruido: number): Busca {
    return { dados: 1 + dividirParaBaixo(ruido, RUIDO_POR_DADO), sobra: ruido % RUIDO_POR_DADO };
}

/** Cada dado acima da Furtividade é um acerto. */
export function contarAcertosBusca(rolados: readonly number[], furtividade: number): number {
    return rolados.filter((rolado) => rolado > furtividade).length;
}
