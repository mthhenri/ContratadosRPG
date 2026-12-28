import type { BonusDto as Bonus, ParcelaDto as Parcela } from "../comum";
import {
    DesvantagemProteseEnum, GrauLesaoEnum, NumeroAgenteEnum, TipoProteseEnum, type AtributoEnum,
} from "../enums";
import {
    CUSTO_PROTESE, DESCONTO_CIRURGIAO, EFEITO_POR_GRAU, GRAUS_LESAO, NOME_LESAO,
    PESO_PROTESE_PESADA, SEM_EFEITO,
} from "./lesoes.dados";

export interface Protese {
    readonly tipo: TipoProteseEnum;

    // Só na Conversão.
    readonly desvantagem?: DesvantagemProteseEnum;

    // Só a Quebradiça quebra.
    readonly quebrada?: boolean;
}

export interface Lesao {
    readonly id: string;
    readonly atributo: AtributoEnum;
    readonly grau: GrauLesaoEnum;
    readonly protese?: Protese;

    // Analgésico ou Estabilizador de Lesão em efeito.
    readonly suprimida?: boolean;
}

// O que uma lesão tira do agente agora.
export interface EfeitoLesao {
    // Dados a menos nos testes do atributo.
    readonly dados: number;

    // Quanto sai do resultado do teste, depois da rolagem.
    readonly valor: number;

    // Pontos a menos no atributo.
    readonly pontos: number;

    // Se há uma capacidade perdida, que o Mestre narra.
    readonly perda: boolean;
}

// Diz o que as lesões e as próteses do agente fazem com ele.
//
// Livro: "Lesões" e "Próteses e Neuropróteses".
export class CalculadorLesoes {
    constructor(private readonly lesoes: readonly Lesao[]) {}

    /** Grau de um golpe: Leve com 1 × a Vida máxima, Grave com 1,5 × e Mortal com 2 ×. */
    calcularGrau(dano: number, vidaMaxima: number): GrauLesaoEnum | null {
        if (dano >= vidaMaxima * 2) return GrauLesaoEnum.MORTAL;
        if (dano >= vidaMaxima * 1.5) return GrauLesaoEnum.GRAVE;
        if (dano >= vidaMaxima) return GrauLesaoEnum.LEVE;

        return null;
    }

    /** Duas do mesmo grau no mesmo atributo viram uma do grau seguinte, sem a prótese. */
    adicionarLesao(nova: Lesao): readonly Lesao[] {
        const igual = this.lesoes.find((lesao) =>
            lesao.atributo === nova.atributo && lesao.grau === nova.grau);

        // A Mortal é o ponto final: cada uma fica separada.
        if (!igual || nova.grau === GrauLesaoEnum.MORTAL) return [...this.lesoes, nova];

        const restantes = this.lesoes.filter((lesao) => lesao !== igual);
        const proximoGrau = GRAUS_LESAO[GRAUS_LESAO.indexOf(nova.grau) + 1];

        // A que subiu pode encontrar outra do novo grau e subir de novo.
        return new CalculadorLesoes(restantes)
            .adicionarLesao({ id: nova.id, atributo: nova.atributo, grau: proximoGrau });
    }

    /** Leve = −1 dado. Grave = −3 no teste. Mortal = −2 pontos e uma Perda. */
    calcularEfeito(lesao: Lesao): EfeitoLesao {
        if (this.estaConvertida(lesao)) return SEM_EFEITO;

        const efeito = EFEITO_POR_GRAU[this.obterGrauVigente(lesao)];

        // O remédio suprime tudo, menos os pontos que a Mortal tirou.
        if (lesao.suprimida) return { ...SEM_EFEITO, pontos: efeito.pontos };

        // Na Mortal, o Reparo devolve a capacidade perdida, e os pontos não voltam.
        const temReparo = lesao.protese?.tipo === TipoProteseEnum.REPARO;

        return { ...efeito, perda: efeito.perda && !temReparo };
    }

    /** O grau que a lesão pesa agora: com o Reparo, a Grave pesa como Leve e segue Grave. */
    obterGrauVigente({ grau, protese }: Lesao): GrauLesaoEnum {
        const temReparo = protese?.tipo === TipoProteseEnum.REPARO;

        return grau === GrauLesaoEnum.GRAVE && temReparo ? GrauLesaoEnum.LEVE : grau;
    }

    /** Os −2 pontos de cada Mortal de um atributo, um por linha da conta. */
    listarPontosPerdidos(atributo: AtributoEnum): readonly Parcela[] {
        return this.lesoes
            .filter((lesao) => lesao.atributo === atributo)
            .map((lesao) => ({
                origem: NOME_LESAO[lesao.grau],
                valor: this.calcularEfeito(lesao).pontos,
            }))
            .filter(({ valor }) => valor !== 0);
    }

    /** O que muda nos testes, e o −1 no limite de gasto de cada prótese Exigente. */
    listarBonus(): readonly Bonus[] {
        const bonus: Bonus[] = [];

        for (const lesao of this.lesoes) {
            const { atributo } = lesao;
            const { dados, valor } = this.calcularEfeito(lesao);
            const origem = NOME_LESAO[this.obterGrauVigente(lesao)];

            if (dados !== 0) {
                bonus.push({
                    origem, valor: dados, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
                });
            }

            if (valor !== 0) {
                bonus.push({ origem, valor, numero: NumeroAgenteEnum.VALOR_TESTE, atributo });
            }

            if (this.temDesvantagem(lesao, DesvantagemProteseEnum.EXIGENTE)) {
                bonus.push({
                    origem: "Prótese Exigente", valor: -1, numero: NumeroAgenteEnum.LIMITE_GASTO,
                });
            }
        }

        return bonus;
    }

    /** Peso das próteses Pesadas: 1 na Leve, 2 na Grave e 3 na Mortal. */
    calcularPesoProteses(): number {
        return this.lesoes
            .filter((lesao) => this.temDesvantagem(lesao, DesvantagemProteseEnum.PESADA))
            .reduce((soma, { grau }) => soma + PESO_PROTESE_PESADA[grau], 0);
    }

    /** Mortais que contam para a aposentadoria: com Reparo conta, com Conversão não. */
    contarMortais(): number {
        return this.lesoes
            .filter((lesao) => lesao.grau === GrauLesaoEnum.MORTAL && !this.estaConvertida(lesao))
            .length;
    }

    /** Custo = preço da tabela − 100 por nível do Cirurgião Privado. A Leve não tem Reparo. */
    calcularCusto(
        grau: GrauLesaoEnum, tipo: TipoProteseEnum, nivelCirurgiao: number,
    ): number | null {
        const custo = CUSTO_PROTESE[tipo][grau];

        if (custo === null) return null;

        return custo - DESCONTO_CIRURGIAO * nivelCirurgiao;
    }

    /** A Conversão apaga a lesão, a não ser que seja a Quebradiça e esteja Quebrada. */
    private estaConvertida({ protese }: Lesao): boolean {
        if (protese?.tipo !== TipoProteseEnum.CONVERSAO) return false;

        const ehQuebradica = protese.desvantagem === DesvantagemProteseEnum.QUEBRADICA;

        return !(ehQuebradica && protese.quebrada);
    }

    /** Se a lesão tem uma prótese de Conversão com esta desvantagem. */
    private temDesvantagem({ protese }: Lesao, desvantagem: DesvantagemProteseEnum): boolean {
        return protese?.tipo === TipoProteseEnum.CONVERSAO && protese.desvantagem === desvantagem;
    }
}
