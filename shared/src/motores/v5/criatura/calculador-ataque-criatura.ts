import { dividirParaBaixo, type DadoDto as Dado, type FormulaDto as Formula } from "../comum";
import { CadenciaEnum, TipoAcaoEnum, type AlcanceEnum } from "../enums";
import {
    BASES_POR_TURNO, BASES_POR_TURNO_CARREGADO, CADENCIAS, DIVISOR_AREA, PONTOS_POR_BASE,
} from "./ataques.dados";
import {
    calcularPrecoCondicao, calcularPrecoDados, conferirCondicao, conferirDados,
    type CondicaoAtaque,
} from "./preco-ataque";

// O que os ataques consultam da criatura.
export interface Atacante {
    readonly nivel: number;
    readonly cadencia: CadenciaEnum;
}

// Um ataque como o Mestre o montou.
export interface AtaqueCriatura {
    // Quantas bases ele gasta. O `contarBases` diz quantas cada ação tem.
    readonly bases: number;

    readonly dados: readonly Dado[];
    readonly condicao?: CondicaoAtaque;
    readonly mental?: boolean;

    // O alcance da área. `CORPO_A_CORPO` é a adjacente. Vazio quando o ataque tem um alvo só.
    readonly area?: AlcanceEnum;
}

// Monta o dano de um ataque de criatura: quantos pontos ele tem e o que sobra como dano fixo.
//
// Guia: "Ataques e Dano" e "Dano por Cadência".
export class CalculadorAtaqueCriatura {
    constructor(private readonly criatura: Atacante, private readonly ataque: AtaqueCriatura) {}

    /** Pontos = valor da base × bases, com o corte do Mental e, depois, o da área. */
    calcularPontos(): number {
        const { area, bases, mental } = this.ataque;

        let pontos = calcularValorBase(this.criatura) * bases;

        // O Mental fica com três quartos.
        if (mental) pontos = dividirParaBaixo(pontos * 3, 4);
        if (area) pontos = dividirParaBaixo(pontos, DIVISOR_AREA[area]);

        return pontos;
    }

    /** Dano fixo = pontos − preço dos dados − preço da condição. */
    montarFormula(): Formula {
        return { dados: this.ataque.dados, fixo: this.calcularPontos() - this.calcularGasto() };
    }

    /** O ataque em área não tem crítico: um 20 só deixa o teste dos alvos mais difícil. */
    temCritico(): boolean {
        return !this.ataque.area;
    }

    /** O que não fecha com o Guia. Nada disso impede de usar o ataque. */
    listarProblemas(): readonly string[] {
        const { area, condicao, dados } = this.ataque;

        const gasto = this.calcularGasto();
        const limite = this.calcularLimiteGasto();
        const estouro = gasto > limite
            ? [`Os dados e a condição custam ${gasto} pontos, e há ${limite}.`]
            : [];

        return [
            ...conferirDados(dados),
            ...(condicao ? conferirCondicao(condicao, Boolean(area)) : []),
            ...estouro,
        ];
    }

    private calcularGasto(): number {
        const { area, condicao, dados } = this.ataque;

        return calcularPrecoDados(dados)
            + (condicao ? calcularPrecoCondicao(condicao, Boolean(area)) : 0);
    }

    /**
     * Só os 15 pontos de cada base compram: o Nível é sempre dano fixo. Num ataque reduzido, os
     * dois já viraram um número só, e ele inteiro compra.
     */
    private calcularLimiteGasto(): number {
        const { area, bases, mental } = this.ataque;
        const reduzido = area || mental || this.criatura.cadencia !== CadenciaEnum.SINGULAR;

        return reduzido ? this.calcularPontos() : PONTOS_POR_BASE * bases;
    }
}

/** Valor da base = (15 + Nível) × a parte da Cadência, para baixo. */
function calcularValorBase({ cadencia, nivel }: Atacante): number {
    const { de, parte } = CADENCIAS[cadencia];

    return dividirParaBaixo((PONTOS_POR_BASE + nivel) * parte, de);
}

/** Bases = 1 no movimento, 2 na padrão e 3 na completa. Sem ataque de movimento, a padrão tem 3. */
export function contarBases(acao: TipoAcaoEnum, temAtaqueMovimento = true): number {
    switch (acao) {
        case TipoAcaoEnum.MOVIMENTO: return 1;
        case TipoAcaoEnum.PADRAO: return temAtaqueMovimento ? 2 : BASES_POR_TURNO;
        case TipoAcaoEnum.COMPLETA: return BASES_POR_TURNO;
        default: return 0;
    }
}

/** Golpe carregado = 4 bases por turno inteiro carregando. Ele sai como ação livre. */
export function contarBasesCarregadas(turnos: number): number {
    return BASES_POR_TURNO_CARREGADO * turnos;
}

/** O ataque pronto da tabela, para quem não quer montar: 2D10 por base. */
export function montarAtaquePronto(bases: number): AtaqueCriatura {
    return { bases, dados: [{ quantidade: 2 * bases, faces: 10 }] };
}
