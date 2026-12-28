/** Por que um novo agente entra no esquadrão (livro: "Iniciando um Novo Agente"). */
export enum SituacaoNovoAgenteEnum {
    /** Morte, chegada no meio da campanha ou início do zero. */
    MORTE_OU_INICIO = "MORTE_OU_INICIO",
    APOSENTADORIA = "APOSENTADORIA",
    /** Sucessor de um Experimento contido ou exterminado. */
    CONTENCAO = "CONTENCAO",
}
