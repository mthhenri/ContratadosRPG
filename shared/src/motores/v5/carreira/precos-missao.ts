import { dividirParaBaixo } from "../comum";

// O que a Fundação cobra e paga por um item fora da loja. Livro: "Pedir Apoio à Fundação" e
// "Recompensas".

/** Suprimento: o item entregue no local custa o dobro. */
export function calcularPrecoSuprimento(preco: number): number {
    return preco * 2;
}

/** No fim da missão, a Fundação recolhe o que passa do limite da patente e paga 3/4. */
export function calcularValorEntrega(valorExcedente: number): number {
    return dividirParaBaixo(valorExcedente * 3, 4);
}

/** Vender um item que ficou acima do limite da patente paga 1/4. */
export function calcularVendaIrregular(preco: number): number {
    return dividirParaBaixo(preco, 4);
}
