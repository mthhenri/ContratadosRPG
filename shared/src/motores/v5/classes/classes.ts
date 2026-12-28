import { ClasseEnum, type ArquetipoEnum, type AtributoEnum } from "../enums";
import { ARQUETIPOS, EXPERIMENTOS, type BonusAtributoOpcoesDto } from "./arquetipos.dados";

export const NOME_CLASSE: Readonly<Record<ClasseEnum, string>> = {
    [ClasseEnum.COMBATENTE]: "Combatente",
    [ClasseEnum.ESPECIALISTA]: "Especialista",
    [ClasseEnum.SUPORTE]: "Suporte",
    [ClasseEnum.EXPERIMENTO_BESTIAL]: "Experimento Bestial",
    [ClasseEnum.EXPERIMENTO_ARTIFICIAL]: "Experimento Artificial",
    [ClasseEnum.EXPERIMENTO_HIBRIDO]: "Experimento Híbrido",
};

/** Classe do agente e, quando ela não é um Experimento, o arquétipo. */
export interface FormacaoDto {
    readonly classe: ClasseEnum;
    readonly arquetipo?: ArquetipoEnum;
}

/** Entrada de `validarBonusAtributo`. */
export interface BonusAtributoValidarDto extends FormacaoDto {
    /** Os atributos que receberam os dois pontos, na ordem da tabela. */
    readonly bonus: readonly AtributoEnum[];
}

export function ehExperimento(classe: ClasseEnum): boolean {
    return classe in EXPERIMENTOS;
}

/** A própria classe ou, no Experimento, a classe de origem. */
export function obterClasseOrigem(classe: ClasseEnum): ClasseEnum {
    return EXPERIMENTOS[classe]?.origem ?? classe;
}

/** Classe e arquétipo têm de combinar: Experimento não tem arquétipo, e as classes exigem um. */
export function validarFormacao({ classe, arquetipo }: FormacaoDto): readonly string[] {
    if (ehExperimento(classe)) {
        return arquetipo ? [`${NOME_CLASSE[classe]} não tem arquétipo.`] : [];
    }
    if (!arquetipo) return [`${NOME_CLASSE[classe]} precisa de um arquétipo.`];
    if (ARQUETIPOS[arquetipo].classe === classe) return [];
    return [`${ARQUETIPOS[arquetipo].nome} não é da classe ${NOME_CLASSE[classe]}.`];
}

/** Opções dos dois pontos que a formação dá na criação. */
export function obterBonusAtributo({ classe, arquetipo }: FormacaoDto): BonusAtributoOpcoesDto {
    return EXPERIMENTOS[classe]?.bonusAtributo
        ?? (arquetipo ? ARQUETIPOS[arquetipo].bonusAtributo : []);
}

/** Confere a escolha dos dois pontos. Vazio quando está certa. */
export function validarBonusAtributo(dto: BonusAtributoValidarDto): readonly string[] {
    const opcoes = obterBonusAtributo(dto);
    const certos = dto.bonus.length === opcoes.length
        && opcoes.every((aceitos, indice) => aceitos.includes(dto.bonus[indice]));
    if (!certos) return ["Os atributos bônus não são os da classe ou do arquétipo."];
    const repetido = new Set(dto.bonus).size < dto.bonus.length;
    return dto.classe === ClasseEnum.EXPERIMENTO_HIBRIDO && repetido
        ? ["O Experimento Híbrido escolhe dois atributos diferentes."]
        : [];
}
