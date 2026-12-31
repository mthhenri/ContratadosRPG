/** O campo não está na entidade. Erro de programação: responde 500. */
export class UnknownFieldException extends Error {
    constructor(
        tabela: string,
        campo: string,
    ) {
        super(`Campo que não existe: ${tabela}.${campo}`);
    }
}
