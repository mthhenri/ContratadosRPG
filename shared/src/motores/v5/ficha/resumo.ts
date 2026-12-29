import { CondicaoEnum } from "../enums";
import type { AgenteCalculado } from "./agente-ficha";
import type { AgenteEmJogoDto as AgenteEmJogo, AgenteResumoDto as AgenteResumo } from "./ficha.dtos";

// O que listas e combate mostram de um agente, tirado dos números já calculados da ficha.

/** Os números principais. */
export function montarResumo(nivel: number, calculado: AgenteCalculado): AgenteResumo {
    return {
        nivel,
        vidaAtual: calculado.vidaAtual,
        vidaMaxima: calculado.vidaMaxima.total,
        energiaAtual: calculado.energiaAtual,
        energiaMaxima: calculado.energiaMaxima.total,
        defesa: calculado.defesa.total,
    };
}

/**
 * O resumo com as reações, a Iniciativa e como ele está. Os dados de Iniciativa separam os da
 * Destreza dos demais, porque quem age por último ainda rola os outros.
 *
 * Livro: "Combate: Iniciativa e Reações".
 */
export function resumirEmJogo(nivel: number, calculado: AgenteCalculado): AgenteEmJogo {
    const { atributos, condicoes, dadosIniciativa, reacoes, valorIniciativa } = calculado;

    const temCondicao = (procurada: CondicaoEnum): boolean =>
        condicoes.some(({ condicao }) => condicao === procurada);

    return {
        ...montarResumo(nivel, calculado),
        esquiva: reacoes.ESQUIVAR.total,
        bloqueio: reacoes.BLOQUEAR.total,
        destreza: atributos.DESTREZA,
        dadoExtraIniciativa: dadosIniciativa.total - Math.max(0, atributos.DESTREZA),
        iniciativaBonus: valorIniciativa.total,
        morrendo: temCondicao(CondicaoEnum.MORRENDO),
        machucado: calculado.machucado,
        inconsciente: temCondicao(CondicaoEnum.INCONSCIENTE),
        sobrecarregado: calculado.sobrecarregado,
    };
}
