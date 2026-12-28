import { dividirParaBaixo, montarConta, type ContaDto, type ModificadoresDto } from "../comum";
import { AmplificadorEnum, AtributoEnum, CondicaoEnum, NumeroAgenteEnum } from "../enums";

export const PRECO_AMPLIFICADOR = 3000;
export const VENDA_AMPLIFICADOR = 2000;
/** O amplificador Defesa soma isto contra um ataque, depois de ver o resultado. */
export const BONUS_AMPLIFICADOR_DEFESA = 5;

export interface AmplificadorDefinicaoDto {
    readonly nome: string;
    /** Atributos cujo teste falho ele refaz. */
    readonly refaz?: readonly AtributoEnum[];
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Lista de Amplificadores". */
export const AMPLIFICADORES: Readonly<Record<AmplificadorEnum, AmplificadorDefinicaoDto>> = {
    [AmplificadorEnum.CONDICIONAMENTO]: {
        nome: "Condicionamento", refaz: [AtributoEnum.DESTREZA, AtributoEnum.VIGOR],
    },
    [AmplificadorEnum.CONSERVADOR]: { nome: "Conservador" },
    [AmplificadorEnum.DEFESA]: { nome: "Defesa" },
    [AmplificadorEnum.INTERPESSOAL]: {
        nome: "Interpessoal", refaz: [AtributoEnum.SOCIAL, AtributoEnum.VONTADE],
    },
    [AmplificadorEnum.INVENTARIO]: { nome: "Inventário" },
    [AmplificadorEnum.LETALIDADE]: { nome: "Letalidade" },
    [AmplificadorEnum.MUSCULAR]: {
        nome: "Muscular", refaz: [AtributoEnum.LUTA, AtributoEnum.FORCA],
    },
    [AmplificadorEnum.PRECISAO]: {
        nome: "Precisão", refaz: [AtributoEnum.PONTARIA, AtributoEnum.MEDICINA],
    },
    [AmplificadorEnum.REFLEXOS]: { nome: "Reflexos" },
    [AmplificadorEnum.RESILIENCIA]: { nome: "Resiliência" },
    [AmplificadorEnum.RESISTENTE]: { nome: "Resistente" },
    [AmplificadorEnum.SINAPSES]: {
        nome: "Sinapses", refaz: [AtributoEnum.INTELECTO, AtributoEnum.SENTIDOS],
    },
    [AmplificadorEnum.VIDA]: { nome: "Vida" },
};

/** Um amplificador instalado. Desligado, ele não funciona nem conta no limite. */
export interface AmplificadorAgenteDto {
    readonly amplificador: AmplificadorEnum;
    readonly desligado?: boolean;
}

/** Entrada de `calcularLimiteAmplificadores`. */
export interface LimiteAmplificadoresCalcularDto extends ModificadoresDto {
    /** Vontade já com as lesões Mortais. */
    readonly vontade: number;
}

/** Vontade ÷ 2 + 1. Fonte: docs/core/sistema-v5.0.0.md — "Amplificadores". */
export function calcularLimiteAmplificadores(dto: LimiteAmplificadoresCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.LIMITE_AMPLIFICADORES },
        base: [
            { origem: "Vontade ÷ 2", valor: dividirParaBaixo(dto.vontade, 2) },
            { origem: "Base", valor: 1 },
        ],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
        minimo: 0,
    });
}

/** Confere repetidos e o limite, sem contar os desligados. */
export function validarAmplificadores(
    amplificadores: readonly AmplificadorAgenteDto[], limite: number,
): readonly string[] {
    const problemas: string[] = [];
    const tipos = new Set(amplificadores.map(({ amplificador }) => amplificador));
    if (tipos.size < amplificadores.length) problemas.push("Não há dois amplificadores iguais.");
    const ligados = amplificadores.filter(({ desligado }) => !desligado).length;
    if (ligados > limite) {
        problemas.push(`Há ${ligados} amplificadores ligados, e o limite é ${limite}.`);
    }
    return problemas;
}

/** Condições do 1D6 de quem repete um amplificador na cena; o 6 não dá nada. */
const CONDICAO_REPETICAO: readonly (CondicaoEnum | null)[] = [
    CondicaoEnum.INCONSCIENTE, CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO, CondicaoEnum.CANSADO,
    CondicaoEnum.ABALADO, null,
];

/** O que sai no 1D6 rola de novo quando é uma condição que o agente já tem. */
export function deveRepetirCondicao(
    condicao: CondicaoEnum | null, condicoes: readonly CondicaoEnum[],
): boolean {
    return condicao !== null && condicoes.includes(condicao);
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Usando um Amplificador". */
export function obterCondicaoRepeticao(d6: number): CondicaoEnum | null {
    const condicao = CONDICAO_REPETICAO[d6 - 1];
    if (condicao === undefined) throw new RangeError(`Resultado de D6 inválido: ${d6}`);
    return condicao;
}
