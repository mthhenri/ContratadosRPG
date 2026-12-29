import { AbordagemSocialEnum, NivelCooperacaoEnum } from "../enums";
import type { TesteCena } from "./teste-cena";

// Quem o agente está interrogando.
export interface Interrogado {
    // De 0 a 10.
    readonly cooperacao: number;
    readonly comecouHostil?: boolean;

    // Abordagens que já falharam com ele.
    readonly falharam?: readonly AbordagemSocialEnum[];
}

// O que muda o resultado de um teste de Social.
export interface TesteConversa extends TesteCena {
    // Maestria Boa Impressão: a falha nunca tira mais de 1.
    readonly boaImpressao?: boolean;

    // Eloquência Persuasiva: a falha não conta.
    readonly falhaIgnorada?: boolean;
}

export interface ConversaAvaliada {
    readonly cooperacao: number;
    readonly nivel: NivelCooperacaoEnum;
    readonly responde: boolean;

    // A Cooperação chegou a 0.
    readonly encerrada: boolean;
}

const COOPERACAO_MAXIMA = 10;

// O que a Boa Impressão soma na Cooperação inicial.
const BOA_IMPRESSAO = 2;

// Passar ou falhar por isto ou mais muda a Cooperação em 2.
const FOLGA_GRANDE = 10;

// A Cooperação em que cada faixa começa. Livro: "Nível de Cooperação".
export const COOPERACAO_MINIMA: Readonly<Record<NivelCooperacaoEnum, number>> = {
    [NivelCooperacaoEnum.HOSTIL]: 0,
    [NivelCooperacaoEnum.EVASIVO]: 1,
    [NivelCooperacaoEnum.DESCONFIADO]: 2,
    [NivelCooperacaoEnum.NEUTRO]: 4,
    [NivelCooperacaoEnum.COLABORATIVO]: 7,
    [NivelCooperacaoEnum.AMIGAVEL]: 10,
};

// Calcula uma conversa com alguém: se o agente ainda pode tentar e o que cada teste muda.
//
// Livro: "Interação Social" e "Maestrias" (Boa Impressão).
export class CalculadorConversa {
    constructor(private readonly interrogado: Interrogado) {}

    /**
     * Com quem começou Hostil, cada agente tenta uma vez. A Autoridade que falhou não volta com a
     * mesma pessoa.
     */
    podeTentar(abordagem?: AbordagemSocialEnum, jaTentou = false): boolean {
        const { comecouHostil, cooperacao, falharam } = this.interrogado;
        const { AUTORIDADE } = AbordagemSocialEnum;

        if (abordagem === AUTORIDADE && falharam?.includes(AUTORIDADE)) return false;
        if (cooperacao > 0) return true;

        return Boolean(comecouHostil) && !jaTentou;
    }

    /** O teste sobe ou desce a Cooperação, e a pessoa só responde no sucesso. */
    avaliarTeste(teste: TesteConversa): ConversaAvaliada {
        const variacao = calcularVariacao(teste);
        const cooperacao = limitarCooperacao(this.interrogado.cooperacao + variacao);

        return {
            cooperacao,
            nivel: obterNivelCooperacao(cooperacao),
            responde: teste.resultado >= teste.dt,
            encerrada: cooperacao === 0,
        };
    }
}

/** Cooperação inicial = a que o Mestre definiu + 2 com a Maestria Boa Impressão. */
export function calcularCooperacaoInicial(inicial: number, boaImpressao = false): number {
    return limitarCooperacao(inicial + (boaImpressao ? BOA_IMPRESSAO : 0));
}

/** A faixa de uma Cooperação de 0 a 10. */
export function obterNivelCooperacao(cooperacao: number): NivelCooperacaoEnum {
    const alcancados = Object.values(NivelCooperacaoEnum)
        .filter((nivel) => cooperacao >= COOPERACAO_MINIMA[nivel]);

    return alcancados.at(-1) ?? NivelCooperacaoEnum.HOSTIL;
}

/** Sobe 1 no sucesso e desce 1 na falha. No crítico, ou por 10 ou mais, muda 2. */
function calcularVariacao(teste: TesteConversa): number {
    const { boaImpressao, critico, dt, falhaIgnorada, resultado } = teste;
    const folga = resultado - dt;

    if (folga >= 0) return critico || folga >= FOLGA_GRANDE ? 2 : 1;
    if (falhaIgnorada) return 0;

    return folga <= -FOLGA_GRANDE && !boaImpressao ? -2 : -1;
}

function limitarCooperacao(valor: number): number {
    return Math.min(COOPERACAO_MAXIMA, Math.max(0, valor));
}
