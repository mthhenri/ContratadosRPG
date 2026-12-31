/** A alteração só trouxe o que aponta o registro. Erro de programação: responde 500. */
export class NothingToSaveException extends Error {
    constructor(tabela: string) {
        super(`Nada para gravar: ${tabela}`);
    }
}
