import { ManobraFurtivaEnum } from "../enums";
import { FURTIVIDADE_MAXIMA, MANOBRAS_FURTIVAS, PASSAGEM_MAXIMA } from "./furtiva.dados";

// O que muda a Furtividade e o Ruído durante a cena. Livro: "Furtividade", "Encontrado" e
// "Manobras de Furtividade".

// Quanto o agente tem agora.
export interface EstadoFurtivo {
    readonly furtividade: number;

    // Os D10 que ainda pode usar para se esconder.
    readonly reserva: number;
}

// Um agente que se escondeu.
export interface AgenteEscondido extends EstadoFurtivo {
    // Os D10 que saíram.
    readonly rolados: readonly number[];
}

// Pontos que vão de um agente para outro.
export interface PassagemFurtividade {
    readonly de: number;
    readonly para: number;
    readonly pontos: number;
}

/** Soma os D10 rolados à Furtividade, até 100, e os tira da reserva. */
export function esconderAgente(
    { furtividade, reserva, rolados }: AgenteEscondido,
): EstadoFurtivo {
    const soma = rolados.reduce((total, rolado) => total + rolado, furtividade);

    return {
        furtividade: Math.min(FURTIVIDADE_MAXIMA, soma),
        reserva: Math.max(0, reserva - rolados.length),
    };
}

/** Quem chega a 0 é encontrado. */
export function perderFurtividade(
    furtividade: number, perda: number,
): { readonly furtividade: number; readonly encontrado: boolean } {
    const restante = Math.max(0, furtividade - perda);

    return { furtividade: restante, encontrado: restante === 0 };
}

/** Puxar para a Sombra: até 10, sem passar do que um tem nem dos 100 do outro. */
export function passarFurtividade(
    { de, para, pontos }: PassagemFurtividade,
): { readonly de: number; readonly para: number } {
    const cabe = Math.min(pontos, PASSAGEM_MAXIMA, de, FURTIVIDADE_MAXIMA - para);
    const passados = Math.max(0, cabe);

    return { de: de - passados, para: para + passados };
}

/** O Ruído da rodada depois das manobras que o tiram. */
export function reduzirRuido(ruido: number, manobras: readonly ManobraFurtivaEnum[]): number {
    const tirado = manobras.reduce(
        (total, manobra) => total + (MANOBRAS_FURTIVAS[manobra].tiraRuido ?? 0), 0,
    );

    return Math.max(0, ruido - tirado);
}

/** Acertos que a manobra custa: a Isca, sempre. O Distrair, quando o teste falha. */
export function contarAcertosManobra(manobra: ManobraFurtivaEnum, passou = false): number {
    if (manobra === ManobraFurtivaEnum.ISCA) return 1;

    return manobra === ManobraFurtivaEnum.DISTRAIR && !passou ? 1 : 0;
}

/** O grupo precisa de um sucesso de Observar para cada agente na cena. */
export function conseguiuObservar(sucessos: number, agentes: number): boolean {
    return sucessos >= agentes;
}
