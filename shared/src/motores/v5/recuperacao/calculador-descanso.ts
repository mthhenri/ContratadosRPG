import {
    dividirParaBaixo, montarContaLivre, somarParcelas, type BaseAgente, type ContaDto as Conta,
    type ParcelaDto as Parcela,
} from "../comum";
import {
    AtributoEnum, DescansoEnum, ItemEnum, NumeroAgenteEnum, type LocalDescansoEnum,
} from "../enums";
import {
    DESCANSO_NA_BASE, DESCANSOS, REFEICOES, type Multiplicadores,
} from "./descanso.dados";

// O que cada 1× de descanso recupera.
export interface UnidadesDescanso {
    readonly energia: Conta;
    readonly vida: Conta;
}

// Como o agente descansou.
export interface Descanso {
    readonly tipo: DescansoEnum;
    readonly insalubre?: boolean;
    readonly confortavel?: boolean;

    // Na Base. Já inclui o ambiente Confortável.
    readonly local?: LocalDescansoEnum;

    readonly interrompido?: boolean;
    readonly equipamentoDescanso?: boolean;

    // Uma refeição por descanso.
    readonly refeicao?: ItemEnum;
}

// Uma barra da ficha antes de recuperar.
export interface Recuperacao {
    readonly atual: number;
    readonly maxima: number;

    // Quanto vale cada 1×.
    readonly unidade: number;

    readonly multiplicador: number;
}

const NADA: Multiplicadores = { energia: 0, vida: 0 };
const CONFORTAVEL: Multiplicadores = { energia: 1, vida: 1 };

// Calcula quanto vale cada 1× de descanso do agente. Quantas vezes ele recupera isso é conta de
// `calcularMultiplicadores`.
//
// Livro: "Descanso" e "Dom" (Sustento, Desperto).
export class CalculadorDescanso {
    constructor(private readonly agente: BaseAgente) {}

    calcularUnidades(): UnidadesDescanso {
        return { energia: this.calcularEnergia(), vida: this.calcularVida() };
    }

    /** Unidade de Energia = 2 + Nível. O que muda o limite de gasto não mexe nela. */
    calcularEnergia(): Conta {
        return this.agente.montarConta(NumeroAgenteEnum.UNIDADE_ENERGIA, [
            { origem: "Base", valor: 2 },
            { origem: "Nível", valor: this.agente.nivel },
        ]);
    }

    /** Unidade de Vida = Vigor × 3 + Nível, no mínimo 0. Nada mais mexe nela. */
    calcularVida(): Conta {
        const { atributos, nivel } = this.agente;

        const parcelas: Parcela[] = [
            { origem: "Vigor", valor: atributos[AtributoEnum.VIGOR] * 3 },
            { origem: "Nível", valor: nivel },
        ];
        const soma = somarParcelas(parcelas);

        if (soma < 0) parcelas.push({ origem: "Mínimo", valor: -soma });

        return montarContaLivre(parcelas);
    }
}

/**
 * Multiplicador de cada barra = o do descanso + o lugar + a refeição + 1 com o Equipamento de
 * Descanso − 1 se insalubre − 1 se interrompido, no mínimo 0.
 */
export function calcularMultiplicadores(descanso: Descanso): Multiplicadores {
    const { equipamentoDescanso, insalubre, interrompido, tipo } = descanso;

    const base = DESCANSOS[tipo];
    const lugar = obterLugar(descanso);
    const refeicao = obterRefeicao(descanso);
    const outros = (equipamentoDescanso ? 1 : 0) - (insalubre ? 1 : 0) - (interrompido ? 1 : 0);

    const somar = (barra: keyof Multiplicadores): number =>
        Math.max(0, base[barra] + lugar[barra] + refeicao[barra] + outros);

    return {
        energia: somar("energia"),
        vida: tipo === DescansoEnum.CURTO ? calcularVidaCurto(descanso) : somar("vida"),
    };
}

/** O que entra na barra = unidade × multiplicador, sem passar do máximo. */
export function calcularRecuperacao(
    { atual, maxima, multiplicador, unidade }: Recuperacao,
): number {
    return Math.min(unidade * multiplicador, Math.max(0, maxima - atual));
}

/** Uma refeição consumida no Refeitório custa a metade. */
export function calcularPrecoRefeitorio(preco: number): number {
    return dividirParaBaixo(preco, 2);
}

/** O lugar da Base já inclui o ambiente Confortável, e os dois não somam. */
function obterLugar({ confortavel, local }: Descanso): Multiplicadores {
    if (local) return DESCANSO_NA_BASE[local];

    return confortavel ? CONFORTAVEL : NADA;
}

/** A Refeição Completa só vale no descanso médio ou longo. */
function obterRefeicao({ refeicao, tipo }: Descanso): Multiplicadores {
    if (!refeicao) return NADA;
    if (tipo === DescansoEnum.CURTO && refeicao === ItemEnum.REFEICAO_COMPLETA) return NADA;

    return REFEICOES[refeicao] ?? NADA;
}

/** O curto só dá Vida com a Refeição Proteica: 1×, que o insalubre ou a interrupção tira. */
function calcularVidaCurto({ insalubre, interrompido, refeicao }: Descanso): number {
    const comeu = refeicao === ItemEnum.REFEICAO_PROTEICA;

    return comeu && !insalubre && !interrompido ? 1 : 0;
}
