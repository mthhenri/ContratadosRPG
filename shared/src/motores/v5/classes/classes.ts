import type { Atributos } from "../atributos";
import type { AtributoEnum, ClasseEnum } from "../enums";
import type { OpcoesBonus } from "./arquetipos.dados";
import { LeitorClasse, type Formacao } from "./leitor-classe";

// Nome antigo de `Formacao`. Sai quando ninguém mais o usar.
export type FormacaoDto = Formacao;

/** Entrada de `validarBonusAtributo`. */
export interface BonusAtributoValidarDto extends Formacao {
    /** Os atributos que receberam os dois pontos, na ordem da tabela. */
    readonly bonus: readonly AtributoEnum[];
    /** Os atributos antes dos dois pontos. Sem eles, o ponto que não cabe não muda de lugar. */
    readonly semBonus?: Atributos;
}

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a classe, para saber se ela é um Experimento. */
export function ehExperimento(classe: ClasseEnum): boolean {
    return new LeitorClasse({ classe }).ehExperimento();
}

/** Repassa ao motor a classe, para saber de que classe ela vem. */
export function obterClasseOrigem(classe: ClasseEnum): ClasseEnum {
    return new LeitorClasse({ classe }).obterOrigem();
}

/** Repassa ao motor a classe e o arquétipo, para saber se os dois combinam. */
export function validarFormacao(formacao: FormacaoDto): readonly string[] {
    return new LeitorClasse(formacao).conferirArquetipo();
}

/** Repassa ao motor a classe e o arquétipo, para saber que pontos eles dão. */
export function obterBonusAtributo(formacao: FormacaoDto): OpcoesBonus {
    return new LeitorClasse(formacao).listarPontosBonus();
}

/** Repassa ao motor a escolha dos pontos. */
export function validarBonusAtributo(
    { bonus, semBonus, ...formacao }: BonusAtributoValidarDto,
): readonly string[] {
    return new LeitorClasse(formacao).conferirPontosBonus(bonus, semBonus);
}
