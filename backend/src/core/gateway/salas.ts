/** Sala de quem tem a ficha 4.1.x aberta. */
export function salaFicha(fichaId: number): string {
    return `ficha:${fichaId}`;
}

/** Sala cheia da campanha: mestre e jogadores, nunca o espectador. */
export function salaCampanha(campanhaId: number): string {
    return `campanha:${campanhaId}`;
}

/**
 * Sala só do espectador (m8-02). Recebe apenas o que os métodos `emitir*` mandam às duas salas, então
 * nenhum aviso de jogo chega a ele por engano.
 */
export function salaCampanhaEspectador(campanhaId: number): string {
    return `campanha:${campanhaId}:espectador`;
}

/**
 * Sala só do mestre (m3-27), que também fica na sala cheia. Recebe a rolagem `PRIVADA`, a cena
 * `PLANEJADA`, o documento oculto e o retrato `documento:leitores` (m9-09).
 */
export function salaCampanhaMestre(campanhaId: number): string {
    return `campanha:${campanhaId}:mestre`;
}

/** Conexões de um jogador ou do mestre nesta campanha (quadro-01). */
export function salaCampanhaUsuario(campanhaId: number, usuarioId: number): string {
    return `campanha:${campanhaId}:usuario:${usuarioId}`;
}
