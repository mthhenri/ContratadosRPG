/** Onde o fragmento está. Os três primeiros são os usos em que o Dom vale. */
export enum UsoFragmentoEnum {
    NA_CARNE = "NA_CARNE",
    ACOPLADO = "ACOPLADO",
    FORJADO = "FORJADO",
    /** No inventário: custa Energia e pesa 1, sem Dom. */
    SOLTO = "SOLTO",
    /** No Estojo de Contenção: inerte. */
    NO_ESTOJO = "NO_ESTOJO",
}
