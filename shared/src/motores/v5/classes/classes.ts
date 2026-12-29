import type { ClasseEnum } from "../enums";
import type { OpcoesBonus } from "./arquetipos.dados";
import { LeitorClasse, type Formacao } from "./leitor-classe";

// Nome antigo de `Formacao`. Sai quando ninguém mais o usar.
export type FormacaoDto = Formacao;

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a classe, para saber se ela é um Experimento. */
export function ehExperimento(classe: ClasseEnum): boolean {
    return new LeitorClasse({ classe }).ehExperimento();
}

/** Repassa ao motor a classe e o arquétipo, para saber que pontos eles dão. */
export function obterBonusAtributo(formacao: FormacaoDto): OpcoesBonus {
    return new LeitorClasse(formacao).listarPontosBonus();
}
