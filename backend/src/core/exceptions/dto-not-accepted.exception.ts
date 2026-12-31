/** A operação não aceita o DTO que veio na chamada. Erro de programação: responde 500. */
export class DtoNotAcceptedException extends Error {
    constructor(
        entidade: string,
        operacao: string,
        recusado: string,
    ) {
        super(`${entidade}: ${operacao.toLowerCase()} não aceita ${recusado}`);
    }
}
