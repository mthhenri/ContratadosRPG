/** A consulta veio sem um filtro que tem índice. Erro de programação: responde 500. */
export class MissingPrimaryFilterException extends Error {
    constructor(tabela: string) {
        super(`Consulta sem filtro principal: ${tabela}`);
    }
}
