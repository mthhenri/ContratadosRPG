import { HabilidadeEnum, ModoFurtivoEnum, TipoAcaoEnum } from "../enums";
import { FALHA_SEM_RUIDO, FURTIVIDADE_MAXIMA, MINIMO_ESCONDERIJO } from "./furtiva.dados";
import type { TesteCena } from "./teste-cena";

// Quem está tentando não ser visto.
export interface AgenteFurtivo {
    readonly destreza: number;

    // Camuflagem Rápida, Gatuno e Passos Furtivos funcionam de outro jeito nesta cena.
    readonly habilidades?: readonly HabilidadeEnum[];
}

// Calcula o que um agente faz na Cena Furtiva: com quanto ele começa, como se esconde e quanto
// Ruído faz. O que a ameaça tira dele é do `CalculadorBusca`.
//
// Livro: "Cena Furtiva" e "Esconderijo".
export class CalculadorFurtividade {
    constructor(private readonly agente: AgenteFurtivo) {}

    /** Mínimo = Destreza × 5 + 10. Quem vem de um esconderijo da Perseguição tem ao menos 50. */
    calcularMinima(veioEsconderijo = false): number {
        const minima = this.agente.destreza * 5 + 10;
        const piso = veioEsconderijo ? Math.max(MINIMO_ESCONDERIJO, minima) : minima;

        return Math.min(FURTIVIDADE_MAXIMA, piso);
    }

    /** Furtividade inicial = 1D100, sem ficar abaixo do mínimo. */
    calcularInicial(rolado: number, veioEsconderijo = false): number {
        return Math.max(rolado, this.calcularMinima(veioEsconderijo));
    }

    /** Reserva = Destreza, em D10. */
    calcularReserva(): number {
        return Math.max(0, this.agente.destreza);
    }

    /** Esconder-se é uma ação padrão. Com o Gatuno, é de movimento. */
    obterAcaoEsconder(): TipoAcaoEnum {
        return this.temHabilidade(HabilidadeEnum.GATUNO)
            ? TipoAcaoEnum.MOVIMENTO : TipoAcaoEnum.PADRAO;
    }

    /**
     * Esconder-se rola 1 D10 da reserva, ou 2 com a Camuflagem Rápida. Com a reserva vazia, só rola
     * quem usa a Sombra Extra.
     */
    contarDadosEsconder(reserva: number, sombraExtra = false): number {
        if (reserva <= 0) return sombraExtra ? 1 : 0;

        const dados = this.temHabilidade(HabilidadeEnum.CAMUFLAGEM_RAPIDA) ? 2 : 1;

        return Math.min(reserva, dados);
    }

    /** Ruído = 2 no Descuidado, 0 no Cauteloso e, no Normal, 1 se falhar. */
    calcularRuido(modo: ModoFurtivoEnum, { dt, resultado }: TesteCena): number {
        if (modo === ModoFurtivoEnum.DESCUIDADO) return 2;
        if (modo === ModoFurtivoEnum.CAUTELOSO) return 0;

        const falta = dt - resultado;
        const semRuido = this.temHabilidade(HabilidadeEnum.PASSOS_FURTIVOS) ? FALHA_SEM_RUIDO : 0;

        return falta > semRuido ? 1 : 0;
    }

    private temHabilidade(habilidade: HabilidadeEnum): boolean {
        return this.agente.habilidades?.includes(habilidade) ?? false;
    }
}
