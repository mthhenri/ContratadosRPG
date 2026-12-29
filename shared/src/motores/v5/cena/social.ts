import { CalculadorConversa } from "./calculador-conversa";
import type {
    ConversaAvaliadaDto, ConversaAvaliarDto, ConversaPermitirDto,
} from "./cena.dtos";

export {
    calcularCooperacaoInicial, COOPERACAO_MINIMA, obterNivelCooperacao,
} from "./calculador-conversa";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor quem está sendo interrogado, para saber se o agente pode tentar. */
export function podeConversar(
    { abordagem, jaTentou, ...interrogado }: ConversaPermitirDto,
): boolean {
    return new CalculadorConversa(interrogado).podeTentar(abordagem, jaTentou);
}

/** Repassa ao motor um teste de Social ao Interrogar. */
export function avaliarConversa({ cooperacao, ...teste }: ConversaAvaliarDto): ConversaAvaliadaDto {
    return new CalculadorConversa({ cooperacao }).avaliarTeste(teste);
}
