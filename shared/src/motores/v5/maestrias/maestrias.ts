import { NOME_ATRIBUTO, TETO_ATRIBUTO, type Atributos } from "../atributos";
import type { MaestriaEnum } from "../enums";
import { MAESTRIAS } from "./maestrias.dados";

// Quem quer ser mestre num atributo. O que a Maestria soma na ficha está em `CalculadorPassivas`, e
// o que ela muda num ataque, em `CalculadorEfeitosAtaque`.
//
// Livro: "Maestrias".

/**
 * A Maestria pede 6 pontos no atributo dela, sem contar o que as lesões tiraram. Devolve o problema
 * em texto; vazio quando está certo.
 */
export function conferirMaestria(maestria: MaestriaEnum, atributos: Atributos): readonly string[] {
    const { nome, atributo } = MAESTRIAS[maestria];

    if (atributos[atributo] >= TETO_ATRIBUTO) return [];

    return [`${nome} pede ${TETO_ATRIBUTO} em ${NOME_ATRIBUTO[atributo]}.`];
}

// Daqui para baixo, a função antiga: ela só chama a de cima e sai quando ninguém mais a usar.

export interface MaestriaValidarDto {
    readonly maestria: MaestriaEnum;
    readonly atributos: Atributos;
}

/** Repassa a Maestria e os atributos. */
export function validarMaestria({ maestria, atributos }: MaestriaValidarDto): readonly string[] {
    return conferirMaestria(maestria, atributos);
}
