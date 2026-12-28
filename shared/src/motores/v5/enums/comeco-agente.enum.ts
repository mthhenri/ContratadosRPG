/** De onde saem o Nível e o Prestígio de um agente que está sendo criado. */
export enum ComecoAgenteEnum {
    /** Nível 0, junto com o esquadrão. */
    ZERO = "ZERO",
    /** Da média de um esquadrão que já joga (livro: "Iniciando um Novo Agente"). */
    ESQUADRAO = "ESQUADRAO",
    /** Do que o Mestre disser. */
    ESCOLHIDO = "ESCOLHIDO",
}
