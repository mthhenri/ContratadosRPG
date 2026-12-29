import { repetirAtributo } from "../atributos";
import {
    BaseAgente, dividirParaBaixo, montarConta, type ContaDto as Conta,
    type ModificadoresDto as Modificadores,
} from "../comum";
import { NumeroAgenteEnum, type AmplificadorEnum, type CondicaoEnum } from "../enums";
import { CONDICOES_REPETICAO } from "./amplificadores.dados";

// Um amplificador instalado. Desligado, ele não funciona nem conta no limite.
export interface AmplificadorInstalado {
    readonly amplificador: AmplificadorEnum;
    readonly desligado?: boolean;
}

// Quantos amplificadores o agente aguenta e o que acontece com quem repete um na cena.
//
// Livro: "Amplificadores" e "Usando um Amplificador".

/** Limite = Vontade ÷ 2 + 1. A Vontade negativa não leva o limite abaixo de 0. */
export function calcularLimiteInstalados({ atributos, modificadores }: BaseAgente): Conta {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.LIMITE_AMPLIFICADORES },
        base: [
            { origem: "Vontade ÷ 2", valor: dividirParaBaixo(atributos.VONTADE, 2) },
            { origem: "Base", valor: 1 },
        ],
        ...modificadores,
        minimo: 0,
    });
}

/** Não há dois iguais, e os ligados cabem no limite. Devolve os problemas em texto. */
export function conferirInstalados(
    instalados: readonly AmplificadorInstalado[], limite: number,
): readonly string[] {
    const problemas: string[] = [];

    const tipos = new Set(instalados.map(({ amplificador }) => amplificador));

    if (tipos.size < instalados.length) problemas.push("Não há dois amplificadores iguais.");

    const ligados = instalados.filter(({ desligado }) => !desligado).length;

    if (ligados > limite) {
        problemas.push(`Há ${ligados} amplificadores ligados, e o limite é ${limite}.`);
    }

    return problemas;
}

/** A condição que o 1D6 dá a quem repete um amplificador na cena. Vazia no 6. */
export function obterCondicaoRepeticao(d6: number): CondicaoEnum | null {
    const condicao = CONDICOES_REPETICAO[d6 - 1];

    if (condicao === undefined) throw new RangeError(`Resultado de D6 inválido: ${d6}`);

    return condicao;
}

/** O 1D6 é rolado de novo quando sai uma condição que o agente já tem. */
export function deveRepetirCondicao(
    condicao: CondicaoEnum | null, condicoes: readonly CondicaoEnum[],
): boolean {
    return condicao !== null && condicoes.includes(condicao);
}

// Daqui para baixo, os nomes antigos: cada um só chama os de cima e sai quando ninguém mais o usar.

export type AmplificadorAgenteDto = AmplificadorInstalado;

export interface LimiteAmplificadoresCalcularDto extends Modificadores {
    readonly vontade: number;
}

/** Repassa a Vontade, para saber quantos amplificadores o agente aguenta. */
export function calcularLimiteAmplificadores(
    { vontade, bonus, ajustes }: LimiteAmplificadoresCalcularDto,
): Conta {
    const agente = new BaseAgente(0, repetirAtributo(vontade), { bonus, ajustes });

    return calcularLimiteInstalados(agente);
}

/** Repassa os instalados e o limite. */
export function validarAmplificadores(
    instalados: readonly AmplificadorInstalado[], limite: number,
): readonly string[] {
    return conferirInstalados(instalados, limite);
}
