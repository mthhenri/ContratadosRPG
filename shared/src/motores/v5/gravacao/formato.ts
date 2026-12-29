import { FICHA } from "../preparador";

// O formato da ficha mora no motor da ficha. Estes são os nomes que a gravação ainda usa.

export { CODIGO, ENDERECOS, obterConferencia } from "../preparador";

/**
 * Confere a ficha inteira e devolve só o primeiro problema, com o endereço dele. Vazio quando ela
 * está no formato. Quem precisa de todos, e das regras do livro, usa o `PreparadorFicha`.
 */
export function conferirFicha(ficha: unknown): string | null {
    return FICHA.conferir(ficha, "ficha");
}
