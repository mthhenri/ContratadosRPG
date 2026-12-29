import type { Atributos } from "../atributos";
import { ClasseEnum, type ArquetipoEnum, type AtributoEnum } from "../enums";
import { ARQUETIPOS, EXPERIMENTOS, NOME_CLASSE, type OpcoesBonus } from "./arquetipos.dados";
import { aceitaBonusAtributo, somarPontoAtributo } from "./ponto-bonus";

// A classe do agente e o arquétipo. O Experimento não tem arquétipo.
export interface Formacao {
    readonly classe: ClasseEnum;
    readonly arquetipo?: ArquetipoEnum;
}

// Diz o que a classe e o arquétipo dão ao agente na criação, e confere as escolhas do jogador. A
// Vida e a Energia de cada classe estão na tabela de `saude-classe.dados.ts`.
//
// Livro: "Classes e Arquétipos" e "Subclasse: Experimentos".
export class LeitorClasse {
    constructor(private readonly formacao: Formacao) {}

    /** Se o agente é um Experimento, a subclasse que fica no lugar do arquétipo. */
    ehExperimento(): boolean {
        return this.formacao.classe in EXPERIMENTOS;
    }

    /** A própria classe. No Experimento, a classe de que ele vem. */
    obterOrigem(): ClasseEnum {
        const { classe } = this.formacao;

        return EXPERIMENTOS[classe]?.origem ?? classe;
    }

    /** Os pontos que ele ganha na criação, cada um com os atributos que podem recebê-lo. */
    listarPontosBonus(): OpcoesBonus {
        const { classe, arquetipo } = this.formacao;

        const experimento = EXPERIMENTOS[classe];

        if (experimento) return experimento.bonusAtributo;

        return arquetipo ? ARQUETIPOS[arquetipo].bonusAtributo : [];
    }

    /** Confere se o arquétipo é da classe. Devolve o problema em texto; vazio quando está certo. */
    conferirArquetipo(): readonly string[] {
        const { classe, arquetipo } = this.formacao;
        const nome = NOME_CLASSE[classe];

        if (this.ehExperimento()) return arquetipo ? [`${nome} não tem arquétipo.`] : [];

        if (!arquetipo) return [`${nome} precisa de um arquétipo.`];

        const escolhido = ARQUETIPOS[arquetipo];

        return escolhido.classe === classe ? [] : [`${escolhido.nome} não é da classe ${nome}.`];
    }

    /**
     * Confere onde o jogador pôs os pontos, na ordem do livro. Com os atributos de antes deles, um
     * ponto que não cabe nos limites da criação pode mudar de lugar.
     */
    conferirPontosBonus(
        escolhidos: readonly AtributoEnum[], semBonus?: Atributos,
    ): readonly string[] {
        const pontos = this.listarPontosBonus();

        const certos = escolhidos.length === pontos.length && pontos.every((opcoes, indice) => {
            // Cada ponto é conferido com os outros já no lugar.
            const outros = escolhidos.filter((_, outro) => outro !== indice);
            const atributos = semBonus && outros.reduce(somarPontoAtributo, semBonus);

            return aceitaBonusAtributo({ opcoes, escolhido: escolhidos[indice], atributos });
        });

        if (!certos) return ["Os atributos bônus não são os da classe ou do arquétipo."];

        // Só o Híbrido é proibido de pôr os dois pontos no mesmo atributo.
        const repetiu = new Set(escolhidos).size < escolhidos.length;

        if (repetiu && this.formacao.classe === ClasseEnum.EXPERIMENTO_HIBRIDO) {
            return ["O Experimento Híbrido escolhe dois atributos diferentes."];
        }

        return [];
    }
}
