import type { BonusDto, DadoDto } from "../comum";
import { AtributoEnum, CicatrizEnum, NumeroAgenteEnum } from "../enums";

export const CUSTO_MAXIMO_PERSONALIDADE = 6;
/** O que a Área da Origem soma num teste dentro dela. Não vale em ataque, reação nem condição. */
export const DADOS_AREA_ORIGEM = 1;
export const ASSUNTOS_AREA = { minimo: 3, maximo: 4 } as const;

/** Entrada de `validarPersonalidade`: o custo da habilidade em cada estágio que ela já tem. */
export interface PersonalidadeValidarDto {
    readonly palavra: string;
    /** O custo base e, depois, o de cada Fortificação. */
    readonly custos: readonly number[];
    /** Fortificações ganhas nos Níveis 7 e 14 e não trocadas. */
    readonly fortificacoes: number;
}

/**
 * A personalidade é uma palavra só, e a habilidade dela custa até 6 E em qualquer estágio.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Personalidade e Fortificação de Traços".
 */
export function validarPersonalidade(dto: PersonalidadeValidarDto): readonly string[] {
    const problemas: string[] = [];
    if (!/^\S+$/.test(dto.palavra.trim())) problemas.push("A personalidade é uma única palavra.");
    if (dto.custos.some((custo) => custo < 0 || custo > CUSTO_MAXIMO_PERSONALIDADE)) {
        problemas.push(`A Habilidade de Personalidade custa até ${CUSTO_MAXIMO_PERSONALIDADE} E.`);
    }
    if (dto.custos.length !== 1 + dto.fortificacoes) {
        problemas.push("Os estágios da Personalidade não batem com as Fortificações.");
    }
    return problemas;
}

/** Entrada de `listarAvisosPersonalidade`: a que está na ficha e as Fortificações de agora. */
export interface PersonalidadeAvisosListarDto {
    readonly palavra: string;
    readonly estagios: readonly { readonly custo: number }[];
    readonly fortificacoes: number;
}

/** "Habilidade", "1ª Fortificação" e "2ª Fortificação". */
export function nomearEstagio(indice: number): string {
    return indice === 0 ? "Habilidade" : `${indice}ª Fortificação`;
}

/** O que está errado ou falta escrever numa personalidade já escolhida. */
export function listarAvisosPersonalidade(
    { palavra, estagios, fortificacoes }: PersonalidadeAvisosListarDto,
): readonly string[] {
    const escritas = estagios.length - 1;
    return [
        ...validarPersonalidade({
            palavra, custos: estagios.map(({ custo }) => custo), fortificacoes: escritas,
        }),
        ...(estagios.length === 0 ? ["Falta escrever a habilidade dela."] : []),
        ...(escritas >= 0 && escritas < fortificacoes
            ? [`Falta escrever a ${nomearEstagio(escritas + 1)}.`] : []),
        ...(escritas > fortificacoes ? [
            `A ${nomearEstagio(fortificacoes + 1)} está escrita, mas o agente não a tem agora.`,
        ] : []),
    ];
}

/** A Área tem três ou quatro assuntos. Fonte: docs/core/sistema-v5.0.0.md — "Origem". */
export function validarAreaOrigem(assuntos: readonly string[]): readonly string[] {
    const { minimo, maximo } = ASSUNTOS_AREA;
    return assuntos.length >= minimo && assuntos.length <= maximo
        ? []
        : [`A Área tem de ${minimo} a ${maximo} assuntos.`];
}

/**
 * Energia que o agente recupera quando a Cicatriz pesa numa cena.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Origem".
 */
export function calcularEnergiaCicatriz(nivel: number): DadoDto {
    const faces = nivel <= 4 ? 4 : nivel <= 9 ? 6 : nivel <= 14 ? 8 : 10;
    return { quantidade: 1, faces };
}

/** Penalidade da Cicatriz ativa: a Fobia pesa em todo teste; o Hábito, nos de Vontade. */
export function listarBonusCicatriz(cicatriz: CicatrizEnum): readonly BonusDto[] {
    const atributos = {
        [CicatrizEnum.FOBIA]: Object.values(AtributoEnum),
        [CicatrizEnum.HABITO]: [AtributoEnum.VONTADE],
        [CicatrizEnum.LACO]: [],
    }[cicatriz];
    return atributos.map((atributo) => ({
        origem: "Cicatriz", valor: -1, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
    }));
}
