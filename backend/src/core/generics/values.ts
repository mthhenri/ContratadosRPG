/*
 * Copia campos de um objeto para outro, um por um. É o que a genérica usa no lugar do spread, porque
 * ela não sabe os nomes dos campos: quem sabe é cada DTO.
 */

export type Valores = Record<string, unknown>;

/** Um objeto novo com os campos da origem, menos os ignorados. */
export function copiarCampos(origem: object, ignorados: readonly string[] = []): Valores {
    const copia: Valores = {};

    for (const [nome, valor] of Object.entries(origem)) {
        if (!ignorados.includes(nome)) copia[nome] = valor;
    }

    return copia;
}

/** Um objeto novo com os campos dos dois. No campo repetido, vale o do segundo. */
export function juntarCampos(base: object, acrescimos: object): Valores {
    const junto = copiarCampos(base);

    for (const [nome, valor] of Object.entries(acrescimos)) {
        junto[nome] = valor;
    }

    return junto;
}
