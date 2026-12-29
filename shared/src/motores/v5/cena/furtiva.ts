import { HabilidadeEnum, type TipoAcaoEnum } from "../enums";
import { CalculadorBusca } from "./calculador-busca";
import { CalculadorFurtividade } from "./calculador-furtividade";
import type {
    DadosEsconderCalcularDto, FurtividadeMinimaCalcularDto, PerdaFurtividadeCalcularDto,
    RuidoCalcularDto,
} from "./cena.dtos";

export { calcularBusca, contarAcertosBusca } from "./calculador-busca";
export { DADOS_DO_MODO, MANOBRAS_FURTIVAS, OBSERVAR_POR_CENA } from "./furtiva.dados";
export {
    conseguiuObservar, contarAcertosManobra, esconderAgente, passarFurtividade, perderFurtividade,
    reduzirRuido,
} from "./furtividade";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Monta o agente para entregar ao motor, com a habilidade que muda aquela conta. */
function criarFurtivo(
    destreza: number, habilidade?: HabilidadeEnum | false,
): CalculadorFurtividade {
    return new CalculadorFurtividade({ destreza, habilidades: habilidade ? [habilidade] : [] });
}

/** Repassa ao motor a Destreza, para saber o menor valor em que a Furtividade começa. */
export function calcularFurtividadeMinima(
    { destreza, esconderijo }: FurtividadeMinimaCalcularDto,
): number {
    return criarFurtivo(destreza).calcularMinima(esconderijo);
}

/** Repassa ao motor o 1D100 do começo da cena. */
export function calcularFurtividadeInicial(
    { destreza, esconderijo, rolado }: FurtividadeMinimaCalcularDto & { readonly rolado: number },
): number {
    return criarFurtivo(destreza).calcularInicial(rolado, esconderijo);
}

/** Repassa ao motor a Destreza, para saber quantos D10 ele tem para se esconder. */
export function calcularReservaFurtividade(destreza: number): number {
    return criarFurtivo(destreza).calcularReserva();
}

/** Repassa ao motor o Gatuno, para saber o que Esconder-se gasta. */
export function obterAcaoEsconder(gatuno = false): TipoAcaoEnum {
    return criarFurtivo(0, gatuno && HabilidadeEnum.GATUNO).obterAcaoEsconder();
}

/** Repassa ao motor a reserva, para saber quantos D10 rolar. */
export function calcularDadosEsconder(
    { camuflagemRapida, reserva, sombraExtra }: DadosEsconderCalcularDto,
): number {
    return criarFurtivo(0, camuflagemRapida && HabilidadeEnum.CAMUFLAGEM_RAPIDA)
        .contarDadosEsconder(reserva, sombraExtra);
}

/** Repassa ao motor um teste, para saber o Ruído que ele faz. */
export function calcularRuido({ modo, passosFurtivos, ...teste }: RuidoCalcularDto): number {
    return criarFurtivo(0, passosFurtivos && HabilidadeEnum.PASSOS_FURTIVOS)
        .calcularRuido(modo, teste);
}

/** Repassa ao motor os acertos da ameaça, para saber quanto a Furtividade cai. */
export function calcularPerdaFurtividade(
    { acertos, comFolego, ...ameaca }: PerdaFurtividadeCalcularDto,
): number {
    return new CalculadorBusca(ameaca).calcularPerda(acertos, comFolego);
}
