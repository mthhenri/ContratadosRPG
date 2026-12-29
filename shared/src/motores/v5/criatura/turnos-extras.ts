// Quem age na rodada, já na ordem da Iniciativa.
export interface QuemAge {
    readonly id: string;

    // Quantos turnos ele tem por rodada. Só a Cadência de uma criatura passa de 1.
    readonly turnos: number;
}

// Um turno da rodada.
export interface TurnoRodada {
    readonly id: string;

    // 1 é o turno da Iniciativa. Os outros são os extras.
    readonly numero: number;
}

/**
 * Espalha os turnos extras: cada um cai logo depois do próximo a agir, e um lugar recebe um extra
 * só. O que não couber fica no fim da rodada.
 *
 * Guia: "Intercalação na Iniciativa".
 */
export function intercalarTurnos(ordem: readonly QuemAge[]): readonly TurnoRodada[] {
    const rodada: TurnoRodada[] = [];

    // Os extras que esperam um lugar, na ordem em que surgiram.
    const espera: { readonly quem: QuemAge; readonly numero: number }[] = [];

    const esperarProximo = (quem: QuemAge, feitos: number): void => {
        if (feitos < quem.turnos) espera.push({ quem, numero: feitos + 1 });
    };

    const agirExtra = (): void => {
        const extra = espera.shift();

        if (!extra) return;

        rodada.push({ id: extra.quem.id, numero: extra.numero });
        esperarProximo(extra.quem, extra.numero);
    };

    for (const quem of ordem) {
        rodada.push({ id: quem.id, numero: 1 });

        // O lugar é de quem já esperava, e não de quem acabou de agir.
        agirExtra();
        esperarProximo(quem, 1);
    }

    while (espera.length > 0) agirExtra();

    return rodada;
}
