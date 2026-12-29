import { calcularCenasMunicao, type ItemAgente } from "../equipamento";

// O que a munição faz além do dano e das condições.
//
// Livro: "Munições" e "Akimbo".

export interface EfeitoMunicao {
    // Cenas que ela dura.
    readonly cenas: number;

    // Turnos em que o alvo não recupera Vida sozinho.
    readonly turnosSelante: number;

    // A Supressora age no crítico. Com 3 empilhamentos, em todo acerto.
    readonly supressora: "CRITICO" | "ACERTO" | null;
}

/** As cenas, a Selante e a Supressora de uma munição. */
export function obterEfeitoMunicao(
    { item, modificacoes }: Pick<ItemAgente, "item" | "modificacoes">,
): EfeitoMunicao {
    const { SELANTE = 0, SUPRESSORA = 0 } = modificacoes;

    let supressora: EfeitoMunicao["supressora"] = null;

    if (SUPRESSORA > 0) supressora = "CRITICO";
    if (SUPRESSORA >= 3) supressora = "ACERTO";

    return {
        cenas: calcularCenasMunicao({ item, modificacoes }),
        turnosSelante: SELANTE,
        supressora,
    };
}

/** Quanto de munição um ataque gasta. O par gasta o dobro. */
export function calcularGastoMunicao({ modificacoes }: ItemAgente): number {
    return modificacoes.AKIMBO ? 2 : 1;
}
