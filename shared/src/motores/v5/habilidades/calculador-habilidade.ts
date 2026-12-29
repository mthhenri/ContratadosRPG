import { NOME_ATRIBUTO } from "../atributos";
import {
    criarParcelaDados, criarParcelaFixa, dividirParaBaixo, montarContaLivre, somarFormulas,
    type BaseAgente, type ContaDto as Conta, type ContaFormulaDto as ContaFormula,
    type ParcelaDto as Parcela,
} from "../comum";
import { calcularDanoCorpo, calcularPontuacaoCorporal } from "../dano";
import { HabilidadeEnum, type AtributoEnum } from "../enums";
import { CalculadorTestes } from "../testes";
import { HABILIDADES } from "./habilidades.dados";
import { ATRIBUTO_DT, NUMEROS_SOMADOS, type ParteSoma } from "./numeros.dados";

// O que muda o custo de um uso.
export interface EntradaCusto {
    // Peso do item sacado com o Sempre Preparado.
    readonly pesoItem?: number;

    // Dados rerolados na Memória Perfeita.
    readonly rerolagens?: number;

    // Segundo uso da Classificação de Campo na mesma criatura e cena.
    readonly segundoUso?: boolean;

    // Quantas penalidades Fora de Ritmo a Energia negativa deu.
    readonly foraDeRitmo?: number;
}

// Um número que a habilidade usa, como a redução do Couro Grosso.
export interface NumeroHabilidade {
    readonly rotulo: string;
    readonly valor: Conta | ContaFormula;
}

const PESO_MAXIMO_SEMPRE_PREPARADO = 3;

// Calcula quanto uma habilidade custa e os números que a ficha mostra ao lado dela.
//
// Livro: "Classes e Arquétipos", "Subclasse: Experimentos", "Habilidades Gerais" e "Energia
// Negativa".
export class CalculadorHabilidade {
    constructor(private readonly agente: BaseAgente) {}

    /** Custo = o da habilidade + 1 por Fora de Ritmo, que não cobra das que não gastam nada. */
    calcularCusto(habilidade: HabilidadeEnum, entrada: EntradaCusto = {}): number {
        const custo = this.calcularCustoBase(habilidade, entrada);

        return custo > 0 ? custo + (entrada.foraDeRitmo ?? 0) : custo;
    }

    /** O Sempre Preparado alcança o item de peso até 3 e até o Intelecto, já para cima. */
    podeSacarPreparado(pesoItem: number): boolean {
        const peso = Math.ceil(pesoItem);

        return peso <= PESO_MAXIMO_SEMPRE_PREPARADO && peso <= this.agente.atributos.INTELECTO;
    }

    /**
     * Os números da habilidade: as somas, os que têm conta própria e a DT. Vazio nas que não têm
     * conta, e nas que olham o atributo do ataque enquanto ele não foi escolhido.
     */
    listarNumeros(
        habilidade: HabilidadeEnum, atributoAtaque?: AtributoEnum,
    ): readonly NumeroHabilidade[] {
        return [
            ...this.listarSomas(habilidade, atributoAtaque),
            ...this.listarContasProprias(habilidade),
            ...this.listarDt(habilidade),
        ];
    }

    /** O custo antes do Fora de Ritmo. Três habilidades têm conta própria. */
    private calcularCustoBase(habilidade: HabilidadeEnum, entrada: EntradaCusto): number {
        switch (habilidade) {
            // Peso do item, para cima, × 2.
            case HabilidadeEnum.SEMPRE_PREPARADO:
                return Math.ceil(entrada.pesoItem ?? 0) * 2;

            // Intelecto ÷ 2 + 1, e mais 1 por dado rerolado.
            case HabilidadeEnum.MEMORIA_PERFEITA:
                return dividirParaBaixo(this.agente.atributos.INTELECTO, 2) + 1
                    + (entrada.rerolagens ?? 0);

            case HabilidadeEnum.CLASSIFICACAO_DE_CAMPO:
                return entrada.segundoUso ? 4 : 2;

            default:
                return HABILIDADES[habilidade].custo!;
        }
    }

    /** Os números que são só uma soma, na ordem da tabela. */
    private listarSomas(
        habilidade: HabilidadeEnum, atributoAtaque?: AtributoEnum,
    ): readonly NumeroHabilidade[] {
        const numeros = NUMEROS_SOMADOS[habilidade] ?? [];

        const usaAtaque = numeros.some(({ soma }) =>
            soma.some((parte) => "atributo" in parte && parte.atributo === "ATAQUE"));

        if (usaAtaque && !atributoAtaque) return [];

        return numeros.map(({ rotulo, soma }) => {
            const parcelas = soma.map((parte) => this.montarParcela(parte, atributoAtaque));

            return { rotulo, valor: somarSemNegativo(parcelas) };
        });
    }

    /** Troca uma parte da tabela pelo valor que ela tem neste agente. */
    private montarParcela(parte: ParteSoma, atributoAtaque?: AtributoEnum): Parcela {
        const { atributos, nivel } = this.agente;

        if ("fixo" in parte) return { origem: "Base", valor: parte.fixo };

        if ("nivel" in parte) {
            return parte.nivel === "METADE"
                ? { origem: "Nível ÷ 2", valor: dividirParaBaixo(nivel, 2) }
                : { origem: "Nível", valor: nivel };
        }

        if ("metadeAtributo" in parte) {
            const { metadeAtributo } = parte;
            const valor = dividirParaBaixo(atributos[metadeAtributo], 2);

            return { origem: `${NOME_ATRIBUTO[metadeAtributo]} ÷ 2`, valor };
        }

        const { vezes = 1 } = parte;
        const atributo = parte.atributo === "ATAQUE" ? atributoAtaque! : parte.atributo;
        const nome = NOME_ATRIBUTO[atributo];

        return {
            origem: vezes === 1 ? nome : `${nome} × ${vezes}`,
            valor: atributos[atributo] * vezes,
        };
    }

    /** Os números que rolam dados ou que não são uma soma simples. */
    private listarContasProprias(habilidade: HabilidadeEnum): readonly NumeroHabilidade[] {
        const { atributos, nivel } = this.agente;

        switch (habilidade) {
            // Metade da Força, nunca abaixo de 1.
            case HabilidadeEnum.GOLPE_CERTEIRO: {
                const valor = Math.max(1, dividirParaBaixo(atributos.FORCA, 2));
                const parcela = { origem: "Força ÷ 2, mínimo 1", valor };

                return [{ rotulo: "Rerola dados até", valor: somarSemNegativo([parcela]) }];
            }

            // Vigor D4 + Nível.
            case HabilidadeEnum.REGENERACAO: {
                const cura = [
                    criarParcelaDados("Vigor", atributos.VIGOR, 4),
                    criarParcelaFixa("Nível", nivel),
                ];

                return [{ rotulo: "Recupera", valor: somarFormulas(cura) }];
            }

            // O dano do Corpo com mais um dado igual. O Corpo sem dado não ganha nenhum.
            case HabilidadeEnum.SALTO_BESTIAL: {
                const corpo = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));

                const dadoExtra = corpo.dados.map(({ faces }) =>
                    criarParcelaDados("Salto Bestial", 1, faces));

                const dano = [{ origem: "Corpo", ...corpo }, ...dadoExtra];

                return [{ rotulo: "Dano", valor: somarFormulas(dano) }];
            }

            // Intelecto D4.
            case HabilidadeEnum.DESCARGA_ELETRICA: {
                const dano = [criarParcelaDados("Intelecto", atributos.INTELECTO, 4)];

                return [{ rotulo: "Dano", valor: somarFormulas(dano) }];
            }

            // O agente perde até Vigor × 2 + Nível, e o aliado recupera o dobro.
            case HabilidadeEnum.TRANSFUSAO: {
                const perde = somarSemNegativo([
                    { origem: "Vigor × 2", valor: atributos.VIGOR * 2 },
                    { origem: "Nível", valor: nivel },
                ]);
                const recupera = somarSemNegativo([
                    { origem: "O dobro", valor: perde.total * 2 },
                ]);

                return [
                    { rotulo: "Perde até", valor: perde },
                    { rotulo: "O aliado recupera até", valor: recupera },
                ];
            }

            // Cada ponto de bônus custa 3 de Vida, e o máximo é metade do Nível.
            case HabilidadeEnum.ESFORCO_EXTRA: {
                const parcela = { origem: "3 por ponto", valor: 3 * dividirParaBaixo(nivel, 2) };

                return [{ rotulo: "Vida gasta", valor: somarSemNegativo([parcela]) }];
            }

            default: return [];
        }
    }

    /** A DT que o alvo testa: a da ficha, com os bônus dela, como o do Dom de Domínio. */
    private listarDt(habilidade: HabilidadeEnum): readonly NumeroHabilidade[] {
        const testes = new CalculadorTestes(this.agente);

        // A única que usa a DT de personagem, e não a de um atributo.
        if (habilidade === HabilidadeEnum.VEM_PRA_CIMA) {
            return [{ rotulo: "DT", valor: testes.calcularDtPersonagem() }];
        }

        const atributo = ATRIBUTO_DT[habilidade];

        return atributo ? [{ rotulo: "DT", valor: testes.calcularDt(atributo) }] : [];
    }
}

/** Soma o que não faz sentido abaixo de 0, como uma redução ou uma duração. */
function somarSemNegativo(parcelas: readonly Parcela[]): Conta {
    const { total } = montarContaLivre(parcelas);

    if (total >= 0) return { total, parcelas };

    return montarContaLivre([...parcelas, { origem: "Mínimo", valor: -total }]);
}
