import { dividirParaBaixo } from "../comum";

/**
 * Corta um golpe inteiro pela metade, para baixo, sem perder ponto entre uma parte e outra. Muda as
 * partes que recebeu.
 */
export function cortarMetade(partes: readonly { dano: number }[]): void {
    let somado = 0;

    for (const parte of partes) {
        // A parte fica com a diferença entre a metade até aqui e a metade até a anterior.
        const jaCortado = dividirParaBaixo(somado, 2);

        somado += parte.dano;
        parte.dano = dividirParaBaixo(somado, 2) - jaCortado;
    }
}
