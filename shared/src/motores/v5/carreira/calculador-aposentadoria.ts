import { PatenteEnum, type ModuloFragmentoEnum } from "../enums";
import { LIMITE_LESOES_MORTAIS } from "../estado/lesoes.dados";
import { DEIXADO_POR_PATENTE, DINHEIRO_POR_PRESTIGIO } from "./aposentadoria.dados";
import { obterOrdemPatente } from "./patentes";

// Quem está se aposentando.
export interface Aposentado {
    readonly patente: PatenteEnum;
    readonly prestigio: number;
}

// Como o corpo e a mente dele estão, na Base e depois dos tratamentos.
export interface SaudeAposentado {
    readonly mortaisAtivas: number;
    readonly traumasSemTratamento: number;
    readonly limiteTraumas: number;
}

// Calcula o que um agente deixa ao se aposentar, em cada caminho.
//
// Livro: "Aposentadoria".
export class CalculadorAposentadoria {
    constructor(private readonly aposentado: Aposentado) {}

    /** Funcionário da Base: o sucessor recebe Prestígio × 250. */
    calcularDinheiro(): number {
        return Math.max(0, this.aposentado.prestigio) * DINHEIRO_POR_PRESTIGIO;
    }

    /** Funcionário da Base: nível 1 no Veterano, até 5 no Líder. Abaixo disso, não há função. */
    calcularNivelFuncao(): number {
        const ordem = obterOrdemPatente(this.aposentado.patente);

        return Math.max(0, ordem - obterOrdemPatente(PatenteEnum.VETERANO) + 1);
    }

    /** Sair da Fundação: os pontos de atributo que o sucessor ganha. */
    obterPontosTreinamento(): number {
        return DEIXADO_POR_PATENTE[this.aposentado.patente].pontosTreinamento;
    }

    /** Contido ou Exterminado: o Módulo do Fragmento da carne dele. */
    obterModuloCarne(): ModuloFragmentoEnum {
        return DEIXADO_POR_PATENTE[this.aposentado.patente].moduloCarne;
    }
}

/** Se o corpo (3 lesões Mortais) ou a mente (Traumas acima do limite) obrigam a parar. */
export function conferirAposentadoria(
    { limiteTraumas, mortaisAtivas, traumasSemTratamento }: SaudeAposentado,
): { readonly corpo: boolean; readonly mente: boolean } {
    return {
        corpo: mortaisAtivas >= LIMITE_LESOES_MORTAIS,
        mente: traumasSemTratamento > limiteTraumas,
    };
}
