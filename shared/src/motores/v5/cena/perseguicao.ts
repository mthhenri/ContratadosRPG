import {
    CalculadorPerseguicao, contarCasas, podeEsconder, type Parada,
} from "./calculador-perseguicao";
import type {
    CasasCalcularDto, EsconderijoUsarDto, PresaAndarDto, TrilhaAndarDto,
} from "./cena.dtos";

export { avancarPerseguidor } from "./calculador-perseguicao";
export { CASAS_DO_SALTO, MANOBRAS_PERSEGUICAO, RITMOS } from "./perseguicao.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a vez de um agente, para saber quantas casas ele anda. */
export function calcularCasas({ dianteDoMedo, ...vez }: CasasCalcularDto): number {
    return contarCasas({ ...vez, dianteMedo: dianteDoMedo });
}

/** Repassa ao motor as casas de um agente, para saber onde ele para. */
export function andarNaTrilha(
    { casas, casasDeMedo, posicao, ultimaCasa, venceuMedo }: TrilhaAndarDto,
): Parada {
    return new CalculadorPerseguicao({ ultimaCasa, casasMedo: casasDeMedo })
        .andarAgente(posicao, casas, venceuMedo);
}

/** Repassa ao motor a presa de uma Caça. */
export function andarPresa({ ultimaCasa, ...presa }: PresaAndarDto): Parada {
    return new CalculadorPerseguicao({ ultimaCasa }).andarPresa(presa);
}

/** Repassa ao motor quem está num esconderijo, para saber se ele pode sumir. */
export function podeSeEsconder({ acabouDeChegar, ...esconderijo }: EsconderijoUsarDto): boolean {
    return podeEsconder({ ...esconderijo, acabouChegar: acabouDeChegar });
}
