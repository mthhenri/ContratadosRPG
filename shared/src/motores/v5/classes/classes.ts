import { cabeNaCriacao, type AtributosDto } from "../atributos";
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
    /** Os atributos antes dos dois pontos. Sem eles, o ponto que não cabe não muda de lugar. */
    readonly semBonus?: AtributosDto;
}

/** Entrada de `aceitaBonusAtributo`. */
export interface BonusAtributoAceitarDto {
    /** Os atributos que a tabela dá para este ponto. */
    readonly opcoes: readonly AtributoEnum[];
    readonly escolhido: AtributoEnum;
    /** Os atributos com tudo, menos este ponto. */
    readonly atributos?: AtributosDto;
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

export function somarPontoAtributo(
    atributos: AtributosDto, atributo: AtributoEnum,
): AtributosDto {
    return { ...atributos, [atributo]: atributos[atributo] + 1 };
}

/**
 * Se o ponto bônus pode ir para o atributo escolhido. Ele só sai da tabela quando nenhuma das
 * opções dela cabe nos limites da criação.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Classes e Arquétipos", Atributos Bônus.
 */
export function aceitaBonusAtributo(
    { atributos, escolhido, opcoes }: BonusAtributoAceitarDto,
): boolean {
    if (opcoes.includes(escolhido)) return true;
    return atributos !== undefined && cabeNaCriacao(atributos)
        && opcoes.every((opcao) => !cabeNaCriacao(somarPontoAtributo(atributos, opcao)));
}

/** Confere a escolha dos dois pontos. Vazio quando está certa. */
export function validarBonusAtributo(dto: BonusAtributoValidarDto): readonly string[] {
    const tabela = obterBonusAtributo(dto);
    const certos = dto.bonus.length === tabela.length
        && tabela.every((opcoes, indice) => aceitaBonusAtributo({
            opcoes, escolhido: dto.bonus[indice],
            atributos: dto.semBonus && dto.bonus.filter((_, outro) => outro !== indice)
                .reduce(somarPontoAtributo, dto.semBonus),
        }));
    if (!certos) return ["Os atributos bônus não são os da classe ou do arquétipo."];
    const repetido = new Set(dto.bonus).size < dto.bonus.length;
    return dto.classe === ClasseEnum.EXPERIMENTO_HIBRIDO && repetido
        ? ["O Experimento Híbrido escolhe dois atributos diferentes."]
        : [];
}
