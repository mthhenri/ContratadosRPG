import { repetirAtributo } from "../atributos";
import { CalculadorIniciativa } from "../combate/calculador-iniciativa";
import { BaseAgente, dividirParaBaixo, type FormulaDto as Formula } from "../comum";
import type { Protecao } from "../defesa/calculador-dano";
import { CategoriaNpcEnum, TipoDanoEnum } from "../enums";
import type { EntradaTeste } from "../rolagem";
import {
    CATEGORIAS_NPC, DESLOCAMENTO_NPC, DESLOCAMENTO_NPC_CORREDOR, NIVEL_SEM_RESISTENCIA,
    type CategoriaNpc,
} from "./npc.dados";

// Um NPC. Ele não tem atributos: a Categoria e o Nível dão todos os números.
export interface Npc {
    readonly categoria: CategoriaNpcEnum;
    readonly nivel: number;
}

// Calcula os números da ficha de um NPC, oponente ou aliado. Os ataques estão no
// `CalculadorAtaqueNpc`, e o golpe que ele sofre passa pelo `CalculadorDano`, como o de um agente.
//
// Guia: "Categoria e Nível", "Se uma Regra Pedir um Atributo", "Oponentes" e "Ataques e
// Equipamentos de NPC".
export class CalculadorNpc {
    // O que a Categoria dá pronto.
    readonly categoria: CategoriaNpc;

    constructor(private readonly npc: Npc) {
        this.categoria = CATEGORIAS_NPC[npc.categoria];
    }

    /** Vida = 50 + 5 × Nível. O Civil tem metade, para baixo. */
    calcularVida(): number {
        const vida = 50 + 5 * this.npc.nivel;

        return this.npc.categoria === CategoriaNpcEnum.CIVIL ? dividirParaBaixo(vida, 2) : vida;
    }

    /** Defesa = Categoria + Nível. Já conta a reação: ele não Esquiva nem Bloqueia. */
    calcularDefesa(): number {
        return this.categoria.defesa + this.npc.nivel;
    }

    /** DT = Categoria + Nível. Vale para tudo o que ele faz. */
    calcularDt(): number {
        return this.categoria.dt + this.npc.nivel;
    }

    /** Teste = dados da Categoria + Nível, com o bônus dela só no que ele é bom. */
    montarTeste(ehBom: boolean): EntradaTeste {
        const { bonusBom, dadosBom, dadosResto } = this.categoria;
        const { nivel } = this.npc;

        return ehBom
            ? { dados: dadosBom, valorFixo: nivel + bonusBom }
            : { dados: dadosResto, valorFixo: nivel };
    }

    /** Iniciativa = o atributo da Categoria em D6. */
    montarIniciativa(): Formula {
        return this.criarIniciativa().montarFormula();
    }

    /** Ele pode rolar todos os dados de Iniciativa de novo. */
    contarRerolagens(): number {
        return this.criarIniciativa().contarRerolagens();
    }

    /** Energia por rodada = 2 + Nível. Ela não acumula, e ninguém a anota. */
    calcularEnergiaRodada(): number {
        return 2 + this.npc.nivel;
    }

    /** A resistência da Categoria, a Físico e Balístico. Até o Nível 2, nenhuma. */
    obterProtecao(): Protecao {
        const valor = this.npc.nivel <= NIVEL_SEM_RESISTENCIA ? 0 : this.categoria.resistencia;
        const { BALISTICO, FISICO } = TipoDanoEnum;

        return { resistenciaDano: 0, resistencias: { [FISICO]: valor, [BALISTICO]: valor } };
    }

    /** 9 metros, ou 10 para quem é bom em correr. */
    calcularDeslocamento(bomCorrer = false): number {
        return bomCorrer ? DESLOCAMENTO_NPC_CORREDOR : DESLOCAMENTO_NPC;
    }

    /** Socorro = metade da Vida máxima, para baixo. O Trunfo da Dose guardada devolve o mesmo. */
    calcularSocorro(): number {
        return dividirParaBaixo(this.calcularVida(), 2);
    }

    /** Dano do Trunfo da Armadilha = 10 + Nível. */
    calcularArmadilha(): number {
        return 10 + this.npc.nivel;
    }

    private criarIniciativa(): CalculadorIniciativa {
        const atributos = repetirAtributo(this.categoria.atributo);

        return new CalculadorIniciativa(new BaseAgente(this.npc.nivel, atributos));
    }
}
