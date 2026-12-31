/** O campo vem de outra tabela e só se lê. Erro de programação: responde 500. */
export class ReadOnlyFieldException extends Error {
    constructor(
        tabela: string,
        campo: string,
    ) {
        super(`Campo que não se grava: ${tabela}.${campo}`);
    }
}
