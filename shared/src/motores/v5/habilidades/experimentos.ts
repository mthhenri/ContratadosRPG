import { dividirParaBaixo } from "../comum";

// O dano que um aliado conectado recebeu, e as resistências de quem divide com ele.
export interface DanoConexao {
    // O que passou das resistências do aliado.
    readonly dano: number;

    // De quem recebe a metade. As resistências aos outros tipos não valem aqui.
    readonly resistenciaDano: number;
    readonly resistenciaMental: number;

    // Contra Mental, vale a resistência Mental, e não a resistência a dano.
    readonly danoMental?: boolean;
}

// O que falta de uma condição.
export interface CondicaoRestante {
    // `null` quando a condição não dura em turnos, como o Caído.
    readonly turnos: number | null;

    // `null` quando a condição não acumula, como as de controle.
    readonly acumulos: number | null;
}

// Contas de três habilidades dos Experimentos. Livro: "Subclasse: Experimentos".

/**
 * DT do Arremesso Brutal = DT de Força + 3 por porte do alvo abaixo do seu, ou − 3 por porte além
 * do primeiro acima.
 */
export function calcularDtArremesso(dtForca: number, portesAcima: number): number {
    if (portesAcima < 0) return dtForca - 3 * portesAcima;

    return dtForca - 3 * Math.max(0, portesAcima - 1);
}

/** Conexão Bizarra: metade do dano, para cima, vai para quem fez a conexão. */
export function dividirDanoConexao(
    { dano, resistenciaDano, resistenciaMental, danoMental }: DanoConexao,
): { readonly aliado: number; readonly conectado: number } {
    const metade = Math.ceil(dano / 2);
    const resistencia = danoMental ? resistenciaMental : resistenciaDano;

    return { aliado: dano - metade, conectado: Math.max(0, metade - resistencia) };
}

/**
 * Enxerto: a condição passa com metade dos turnos e dos acúmulos. Se um deles chegar a 0, ela some,
 * e o resultado é vazio. Sem duração em turnos, passa inteira.
 */
export function dividirCondicaoEnxerto(condicao: CondicaoRestante): CondicaoRestante | null {
    if (condicao.turnos === null) return condicao;

    const turnos = dividirParaBaixo(condicao.turnos, 2);
    const acumulos = condicao.acumulos === null ? null : dividirParaBaixo(condicao.acumulos, 2);

    return turnos > 0 && acumulos !== 0 ? { turnos, acumulos } : null;
}
