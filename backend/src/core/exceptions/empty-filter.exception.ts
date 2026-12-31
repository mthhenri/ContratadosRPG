/** Um filtro vazio traria os dados de todo mundo. Erro de programação: responde 500. */
export class EmptyFilterException extends Error {
    constructor(
        tabela: string,
        campo: string,
    ) {
        super(`Filtro vazio: ${tabela}.${campo}`);
    }
}
