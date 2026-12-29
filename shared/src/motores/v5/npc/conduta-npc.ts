import { obterNivelCooperacao } from "../cena";
import { NivelCooperacaoEnum } from "../enums";

// O que um aliado faz com um pedido do grupo.
export type RespostaPedido = "FAZ_COM_RISCO" | "FAZ_SEM_RISCO" | "CUIDA_DE_SI";

// O que o Teste de Medo faz com um NPC.
export type MedoNpc = "QUEBRA" | "QUEBRA_COM_MARCA";

// Falhar por isto ou mais deixa uma marca que não sai.
const FALHA_GRAVE = 10;

// Do que ajuda mais para o que ajuda menos.
const RESPOSTAS: readonly RespostaPedido[] = ["FAZ_COM_RISCO", "FAZ_SEM_RISCO", "CUIDA_DE_SI"];

/**
 * Com Cooperação 7 ou mais, o aliado faz mesmo com risco; de 4 a 6, só se não se arriscar; abaixo
 * disso, cuida de si. O pedido que esbarra no que ele teme desce um degrau.
 *
 * Guia: "Ele Aceita?".
 */
export function avaliarPedido(cooperacao: number, esbarraNoMedo = false): RespostaPedido {
    const degrau = obterDegrau(obterNivelCooperacao(cooperacao)) + (esbarraNoMedo ? 1 : 0);

    return RESPOSTAS[Math.min(RESPOSTAS.length - 1, degrau)];
}

/** O segredo só sai com Cooperação 7 ou mais. */
export function podeContarSegredo(cooperacao: number): boolean {
    return obterDegrau(obterNivelCooperacao(cooperacao)) === 0;
}

/**
 * O NPC faz o mesmo Teste de Medo dos agentes. Quem falha quebra na hora, e quem falha por 10 ou
 * mais não volta a ser quem era.
 *
 * Guia: "Sanidade de NPC".
 */
export function avaliarMedoNpc(resultado: number, dt: number): MedoNpc | null {
    const falta = dt - resultado;

    if (falta <= 0) return null;

    return falta >= FALHA_GRAVE ? "QUEBRA_COM_MARCA" : "QUEBRA";
}

function obterDegrau(nivel: NivelCooperacaoEnum): number {
    switch (nivel) {
        case NivelCooperacaoEnum.AMIGAVEL:
        case NivelCooperacaoEnum.COLABORATIVO: return 0;
        case NivelCooperacaoEnum.NEUTRO: return 1;
        default: return 2;
    }
}
