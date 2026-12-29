import type { AtualizadorFicha, FichaAntiga, Troca } from "./atualizador-ficha";
import { ehObjeto, type Conferencia, type Falha } from "./conferencia";

// Um ponto da ficha que precisa de correção.
export interface Problema extends Falha {
    // Estrutura: a ficha não está no formato, e é recusada. Regra: está no formato, mas não segue o
    // livro, e isso só avisa.
    readonly tipo: "estrutura" | "regra";
}

// O que o preparador devolve de uma ficha.
export interface FichaPreparada<TFicha> {
    // No formato de hoje, completa e pronta para as contas. `null` enquanto houver problema de
    // estrutura.
    readonly ficha: TFicha | null;

    readonly problemas: readonly Problema[];

    // O que o motor trocou sozinho numa ficha antiga.
    readonly trocas: readonly Troca[];
}

// O que muda de um tipo de ficha para outro. Os quatro estão em `padroes.ts`.
export interface PadraoFicha<TFicha> {
    readonly atualizador: AtualizadorFicha;
    readonly formato: Pick<Conferencia<TFicha>, "listarProblemas">;

    /** Põe o valor vazio no que faltou. */
    completar(ficha: FichaAntiga): unknown;

    /** O que não segue o livro, numa ficha que já está no formato. */
    listarFalhas(ficha: TFicha): readonly Falha[];
}

// Recebe uma ficha qualquer e diz se ela está no padrão. Ele não guarda nada: funciona igual para
// quem vai gravar, só validar ou outra coisa.
export class PreparadorFicha<TFicha> {
    constructor(private readonly padrao: PadraoFicha<TFicha>) {}

    /**
     * Quatro passos: atualiza a ficha antiga, completa o que faltou, confere o formato e, com ele
     * certo, as regras. O que não tem um valor certo é apontado, e quem corrige é a pessoa.
     */
    preparar(recebida: unknown): FichaPreparada<TFicha> {
        const { atualizador, formato } = this.padrao;

        if (!ehObjeto(recebida)) {
            return recusar([{ lugar: "ficha", texto: "esperava um conjunto de campos" }]);
        }

        if (atualizador.ehMaisNova(recebida)) {
            return recusar([{
                lugar: "formato", texto: "a ficha foi salva por uma versão mais nova do site",
            }]);
        }

        // 1. Atualizar.
        const { ficha: atualizada, trocas } = atualizador.atualizar(recebida);

        // 2. Completar.
        const completa = this.padrao.completar(atualizada);

        // 3. Formato: o que está errado recusa a ficha.
        const estrutura = formato.listarProblemas(completa, "");

        if (estrutura.length > 0) return recusar(estrutura, trocas);

        // 4. Regras: só avisam.
        const ficha = completa as TFicha;
        const regras = this.padrao.listarFalhas(ficha);

        return { ficha, trocas, problemas: regras.map((falha) => ({ ...falha, tipo: "regra" })) };
    }
}

/** Uma ficha com problema de estrutura não sai para as contas. */
function recusar(falhas: readonly Falha[], trocas: readonly Troca[] = []): FichaPreparada<never> {
    return {
        ficha: null,
        problemas: falhas.map((falha) => ({ ...falha, tipo: "estrutura" })),
        trocas,
    };
}
