import { dividirParaBaixo, type DadoDto as Dado, type FormulaDto as Formula } from "../comum";
import {
    calcularPrecoCondicao, calcularPrecoDados, conferirCondicao, conferirGasto, type CondicaoAtaque,
} from "../criatura";
import { CategoriaNpcEnum, type ArmaNpcEnum } from "../enums";
import { ARMAS_NPC, CRITICO_FIXO, PONTOS_ATAQUE_NPC } from "./ataques-npc.dados";
import type { Npc } from "./calculador-npc";
import { NIVEL_MAXIMO_NPC } from "./npc.dados";

// O que muda um ataque simples.
export interface OpcoesAtaqueNpc {
    readonly condicao?: CondicaoAtaque;

    // Gasta os dois ataques do turno e causa o dano de um em todos na área.
    readonly emArea?: boolean;
}

// O dano de quem não quer rolar dados.
export interface DanoFixo {
    readonly normal: number;
    readonly critico: number;
}

// As Categorias, da mais fraca para a mais forte.
const CATEGORIAS = Object.values(CategoriaNpcEnum);

// Calcula o dano de um ataque simples de NPC. O Nível dá os pontos; a arma dá só os dados, porque o
// resto é treino.
//
// Guia: "Ataques e Equipamentos de NPC".
export class CalculadorAtaqueNpc {
    constructor(private readonly npc: Npc) {}

    /** Pontos = os da tabela do Nível. O Civil tem metade, para baixo. */
    calcularPontos(): number {
        const { categoria, nivel } = this.npc;
        const pontos = PONTOS_ATAQUE_NPC[Math.min(NIVEL_MAXIMO_NPC, Math.max(0, nivel))];

        return categoria === CategoriaNpcEnum.CIVIL ? dividirParaBaixo(pontos, 2) : pontos;
    }

    /** Com pressa, os pontos são o dano, e o crítico soma 10. */
    calcularDanoFixo(): DanoFixo {
        const normal = this.calcularPontos();

        return { normal, critico: normal + CRITICO_FIXO };
    }

    /**
     * A arma dele, que é a que fica no chão. Se ela causar mais que os pontos do Nível, vale a da
     * Categoria de baixo. Vazia quando a Categoria não usa essa arma.
     */
    obterArma(arma: ArmaNpcEnum): Formula | null {
        const { categoria } = this.npc;

        if (!ARMAS_NPC[categoria][arma]) return null;

        const pontos = this.calcularPontos();

        // Da Categoria dele até o Civil, só as que usam essa arma.
        const linhas = CATEGORIAS.slice(0, CATEGORIAS.indexOf(categoria) + 1).reverse()
            .flatMap((linha) => ARMAS_NPC[linha][arma] ?? []);

        return linhas.find((linha) => medirArma(linha) <= pontos) ?? linhas[linhas.length - 1];
    }

    /** Dano = dados da arma + o que sobra dos pontos depois dos dados e da condição. */
    montarFormula(arma: ArmaNpcEnum, opcoes: OpcoesAtaqueNpc = {}): Formula | null {
        const propria = this.obterArma(arma);

        if (!propria) return null;

        const { dados } = propria;

        return { dados, fixo: this.calcularPontos() - calcularGasto(dados, opcoes) };
    }

    /**
     * O que não fecha com o Guia. Nada disso impede de usar o ataque. Vazio também quando a
     * Categoria não usa a arma: aí não há ataque.
     */
    listarProblemas(arma: ArmaNpcEnum, opcoes: OpcoesAtaqueNpc = {}): readonly string[] {
        const { condicao, emArea } = opcoes;
        const propria = this.obterArma(arma);

        if (!propria) return [];

        return [
            ...(condicao ? conferirCondicao(condicao, emArea) : []),
            ...conferirGasto(calcularGasto(propria.dados, opcoes), this.calcularPontos()),
        ];
    }
}

/** Gasto = preço dos dados da arma + preço da condição. */
function calcularGasto(
    dados: readonly Dado[], { condicao, emArea }: OpcoesAtaqueNpc,
): number {
    return calcularPrecoDados(dados) + (condicao ? calcularPrecoCondicao(condicao, emArea) : 0);
}

/** Quanto a arma causa, na medida dos pontos: preço dos dados + dano fixo, sem o atributo. */
function medirArma({ dados, fixo }: Formula): number {
    return calcularPrecoDados(dados) + fixo;
}
