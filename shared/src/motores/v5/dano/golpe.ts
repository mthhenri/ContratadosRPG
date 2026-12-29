import {
    calcularMaximo, dividirParaBaixo, type ContaFormulaDto as ContaFormula, type DadoDto as Dado,
} from "../comum";
import {
    estaFuncionando, type ItemAgente, type Modificacoes, type TipoDanoCompleto,
} from "../equipamento";
import type { ModificacaoEnum } from "../enums";
import { TIPOS_TROCA } from "./dano.dados";

// O que vale para o dano de qualquer golpe, venha ele de uma arma, do Corpo ou de um explosivo.
//
// Livro: "Troca de Tipo", "Crítico", "Dano Furtivo" e "Escudos" (Espinhos).

// Um valor de dano que já saiu, com o tipo dele.
export interface DanoTipado {
    readonly dano: number;
    readonly tipo: TipoDanoCompleto | null;
}

// A modificação que troca o tipo: metade do dano na compra, o dano inteiro no 3º empilhamento.
export interface TrocaTipo {
    readonly tipo: TipoDanoCompleto;
    readonly inteira: boolean;
}

// O dano de um ataque, com a conta aberta.
export interface DanoAtaque {
    readonly formula: ContaFormula;

    // O tipo do dano que não foi trocado. Com a troca inteira, já é o novo. Vazio no dano sem tipo.
    readonly tipo: TipoDanoCompleto | null;

    readonly troca: TrocaTipo | null;

    // A base da arma, com o par, antes da Potência e da Pesada: é o que as modificações olham.
    readonly base: Dado;
}

/** A troca de tipo do item, que só aceita uma. */
export function obterTrocaTipo(modificacoes: Modificacoes): TrocaTipo | null {
    for (const [modificacao, tipo] of Object.entries(TIPOS_TROCA)) {
        const empilhamentos = modificacoes[modificacao as ModificacaoEnum] ?? 0;

        if (empilhamentos > 0) return { tipo, inteira: empilhamentos >= 3 };
    }

    return null;
}

/** Metade do valor máximo da base, para baixo. É o que a Letal e a Perfurante usam. */
export function calcularMetadeMaximo({ quantidade, faces }: Dado): number {
    return dividirParaBaixo(quantidade * faces, 2);
}

/** Dano do crítico = os dados no máximo + o valor fixo, que não muda. */
export function calcularDanoCritico({ formula }: Pick<DanoAtaque, "formula">): number {
    return calcularMaximo(formula);
}

/** Divide um dano que já saiu pelos tipos do ataque. Na troca pela metade, o total não muda. */
export function repartirDano(
    dano: number, { tipo, troca }: Pick<DanoAtaque, "tipo" | "troca">,
): readonly DanoTipado[] {
    if (!troca || troca.inteira) return [{ dano, tipo }];

    // A metade para baixo fica com o tipo novo, e o resto, com o da arma.
    const trocado = dividirParaBaixo(dano, 2);

    return [{ dano: trocado, tipo: troca.tipo }, { dano: dano - trocado, tipo }];
}

/** Dano Furtivo = 1D6. Com o Instinto Assassino, 1D8, e mais 1 a cada 5 Níveis. */
export function calcularDanoFurtivo(nivel: number, instintoAssassino: boolean): Dado {
    if (!instintoAssassino) return { quantidade: 1, faces: 6 };

    return { quantidade: 1 + dividirParaBaixo(nivel, 5), faces: 8 };
}

/** Espinhos = 1D4 por empilhamento, a cada ataque corpo a corpo recebido. Só o maior dispara. */
export function calcularEspinhos(itens: readonly ItemAgente[]): Dado | null {
    const empilhamentos = itens
        .filter(estaFuncionando)
        .map(({ modificacoes }) => modificacoes.ESPINHOS ?? 0);

    const maior = Math.max(0, ...empilhamentos);

    return maior > 0 ? { quantidade: maior, faces: 4 } : null;
}
