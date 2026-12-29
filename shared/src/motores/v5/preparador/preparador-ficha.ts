import type { AgenteFichaDto as Ficha } from "../gravacao/gravacao.dtos";
import { ehObjeto, type Falha } from "./conferencia";
import { ConferidorRegras } from "./conferidor-regras";
import { completarFicha } from "./ficha-vazia";
import { FICHA } from "./formato-ficha";

// Um ponto da ficha que precisa de correção.
export interface Problema extends Falha {
    // Estrutura: a ficha não está no formato, e é recusada. Regra: está no formato, mas não segue o
    // livro, e isso só avisa.
    readonly tipo: "estrutura" | "regra";
}

// O que o preparador devolve de uma ficha.
export interface FichaPreparada {
    // Completa e pronta para as contas. `null` enquanto houver problema de estrutura.
    readonly ficha: Ficha | null;

    readonly problemas: readonly Problema[];
}

// Recebe uma ficha qualquer e diz se ela está no padrão. Ele não guarda nada: funciona igual para
// quem vai gravar, só validar ou outra coisa.
export class PreparadorFicha {
    /**
     * Completa o que faltou, confere o formato e, com ele certo, as regras. Só o campo ausente
     * entra sozinho, com o valor vazio: o resto é apontado, e quem corrige é a pessoa.
     */
    preparar(recebida: unknown): FichaPreparada {
        const completa = ehObjeto(recebida) ? completarFicha(recebida) : recebida;

        const estrutura = FICHA.listarProblemas(completa, "");

        if (estrutura.length > 0) {
            return { ficha: null, problemas: estrutura.map(marcarEstrutura) };
        }

        const ficha = completa as Ficha;
        const regras = new ConferidorRegras(ficha).listarFalhas();

        return { ficha, problemas: regras.map((falha) => ({ ...falha, tipo: "regra" })) };
    }
}

/** O que não é nem uma ficha não tem lugar dentro dela. */
function marcarEstrutura({ lugar, texto }: Falha): Problema {
    return { lugar: lugar || "ficha", texto, tipo: "estrutura" };
}
