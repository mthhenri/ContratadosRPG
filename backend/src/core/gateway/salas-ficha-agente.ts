/** Sala de quem edita a ficha 5.0.0: recebe a revisão inteira (m13-06). */
export function salaFichaAgente(fichaId: number): string {
    return `ficha-agente:${fichaId}`;
}

/** Sala de quem só visualiza: recebe a revisão sem as partes privadas. */
export function salaFichaAgenteLeitura(fichaId: number): string {
    return `ficha-agente:${fichaId}:leitura`;
}
