import { converterAtributoEmDados, type Atributos } from "../atributos";
import { CalculadorIniciativa } from "../combate/calculador-iniciativa";
import { BaseAgente, dividirParaBaixo, type FormulaDto as Formula } from "../comum";
import {
    AtributoEnum, TenacidadeEnum, type ModuloFragmentoEnum, type RegeneracaoEnum,
} from "../enums";
import { calcularModuloCriatura } from "../fragmentos";
import type { EntradaTeste } from "../rolagem";
import {
    DESLOCAMENTOS_SUGERIDOS, NIVEIS_CRIATURA, NIVEL_MAXIMO_CRIATURA, REGENERACOES, TENACIDADES,
    type DeslocamentoSugerido, type NivelCriatura,
} from "./criatura.dados";

// O que o Mestre decide sobre uma criatura.
export interface Criatura {
    // De 0 a 20, na mesma escala dos agentes. Decide a Defesa, os testes, as DTs e o dano.
    readonly nivel: number;

    // Para quantos agentes ela foi feita. Só muda a Vida.
    readonly efetivo: number;

    readonly atributos: Atributos;
    readonly tenacidade: TenacidadeEnum;

    // Só na Absoluta, que multiplica a Vida por 4 ou mais.
    readonly multiplicador?: number;
}

// Conter a criatura no meio da luta é uma Cena de Resistência sem prazo.
export interface Contencao {
    // O Progresso que o grupo precisa somar.
    readonly objetivo: number;

    readonly dt: number;
}

// Calcula os números da ficha de uma criatura. As resistências estão no `CalculadorResistencias`, e
// os ataques, no `CalculadorAtaqueCriatura`.
//
// Guia: "Nível, Efetivo e Valor de Desafio", "Atributos", "Testes e DTs", "Vida e Tenacidade",
// "Defesa", "Contra-Ataque" e "Cadência".
export class CalculadorCriatura {
    constructor(private readonly criatura: Criatura) {}

    /** VD = Nível × (Efetivo + 5) ÷ 2, no múltiplo de 5 mais próximo. Nenhuma conta usa a VD. */
    calcularVd(): number {
        const { efetivo, nivel } = this.criatura;

        return 5 * Math.round(nivel * (efetivo + 5) / 2 / 5);
    }

    /** Vida por agente = 50 + 15 × Nível + 10 × Vigor. */
    calcularVidaAgente(): number {
        const { atributos, nivel } = this.criatura;

        return 50 + 15 * nivel + 10 * atributos[AtributoEnum.VIGOR];
    }

    /** Vida = Vida por agente × Efetivo × Tenacidade, para baixo. */
    calcularVida(): number {
        const { efetivo, multiplicador, tenacidade } = this.criatura;

        const daTabela = TENACIDADES[tenacidade].multiplicador;
        const vezes = tenacidade === TenacidadeEnum.ABSOLUTA
            ? Math.max(daTabela, multiplicador ?? daTabela)
            : daTabela;

        return Math.floor(this.calcularVidaAgente() * efetivo * vezes);
    }

    /** Defesa = a da tabela. Não depende de atributo, e a criatura não Bloqueia nem Esquiva. */
    obterDefesa(): number {
        return obterNivelCriatura(this.criatura.nivel).defesa;
    }

    /** Teste = maior dado + Nível + atributo ÷ 2. Os dados são os mesmos de um agente. */
    montarTeste(atributo: AtributoEnum): EntradaTeste {
        const { atributos, nivel } = this.criatura;
        const valor = atributos[atributo];

        return {
            dados: converterAtributoEmDados(valor),
            valorFixo: nivel + dividirParaBaixo(valor, 2),
        };
    }

    /** DT = 10 + Nível + atributo. A do agente soma o atributo × 2; a da criatura, não. */
    calcularDt(atributo: AtributoEnum): number {
        return 10 + this.criatura.nivel + this.criatura.atributos[atributo];
    }

    /** Iniciativa = Destreza em D6, como nos agentes. */
    montarIniciativa(): Formula {
        return this.criarIniciativa().montarFormula();
    }

    /** Os dados de Iniciativa que ela pode rolar de novo: até os Sentidos. */
    contarRerolagens(): number {
        return this.criarIniciativa().contarRerolagens();
    }

    /**
     * Com Luta no limite, ela contra-ataca uma vez por rodada quem errar um ataque corpo a corpo. O
     * dano é o de uma ação de movimento.
     */
    podeContraAtacar(): boolean {
        const { atributos, nivel } = this.criatura;

        return atributos[AtributoEnum.LUTA] >= obterNivelCriatura(nivel).limite;
    }

    /** Vida que volta no início do turno = parte da Vida máxima, para baixo. */
    calcularRegeneracao(intensidade: RegeneracaoEnum, condicional = false): number {
        const porcentagem = REGENERACOES[intensidade].porcentagem * (condicional ? 2 : 1);

        return dividirParaBaixo(this.calcularVida() * porcentagem, 100);
    }

    /** Objetivo = Efetivo × 2. DT = 10 + Nível. */
    calcularContencao(): Contencao {
        const { efetivo, nivel } = this.criatura;

        return { objetivo: efetivo * 2, dt: 10 + nivel };
    }

    /** O Módulo do fragmento que ela deixa ao morrer. A Descartável não deixa nenhum. */
    obterModuloFragmento(): ModuloFragmentoEnum | null {
        const { nivel, tenacidade } = this.criatura;

        return tenacidade === TenacidadeEnum.DESCARTAVEL ? null : calcularModuloCriatura(nivel);
    }

    private criarIniciativa(): CalculadorIniciativa {
        const { atributos, nivel } = this.criatura;

        return new CalculadorIniciativa(new BaseAgente(nivel, atributos));
    }
}

/** A linha da tabela por Nível. Abaixo de 0 vale a primeira, e acima de 20, a última. */
export function obterNivelCriatura(nivel: number): NivelCriatura {
    return NIVEIS_CRIATURA[Math.min(NIVEL_MAXIMO_CRIATURA, Math.max(0, nivel))];
}

/** O deslocamento terrestre sugerido para uma Destreza. */
export function sugerirDeslocamento(destreza: number): DeslocamentoSugerido {
    const linha = DESLOCAMENTOS_SUGERIDOS.find((sugerido) => destreza <= sugerido.destreza);

    return linha ?? DESLOCAMENTOS_SUGERIDOS[DESLOCAMENTOS_SUGERIDOS.length - 1];
}
