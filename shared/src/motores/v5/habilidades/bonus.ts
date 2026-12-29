import { conferirMutacoes, type Mutacao } from "./mutacoes";

// A função antiga: ela só chama o motor e sai quando ninguém mais a usar.

/** Repassa as mutações escolhidas. */
export function validarMutacoes(mutacoes: readonly Mutacao[]): readonly string[] {
    return conferirMutacoes(mutacoes);
}
