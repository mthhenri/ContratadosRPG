import { ATRIBUTOS, ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS } from "../atributos/atributos.dados";
import { AtributoEnum, CondicaoEnum } from "../enums";

const { DESTREZA, FORCA, LUTA, MEDICINA, PONTARIA, SENTIDOS, VIGOR, VONTADE } = AtributoEnum;

// O que o livro define para uma condição.
export interface Condicao {
    readonly nome: string;

    // O grupo dela. Algumas habilidades só agem sobre um dos dois.
    readonly grupo: "FISICA" | "MENTAL" | null;

    // O que ela faz, em uma frase.
    readonly efeito: string;

    // Atributos do teste. Vazio quando a condição não tem teste próprio.
    readonly resiste: readonly AtributoEnum[];
}

/** Uma linha da tabela de condições. */
function criarCondicao(
    nome: string, grupo: Condicao["grupo"], efeito: string, ...resiste: readonly AtributoEnum[]
): Condicao {
    return { nome, grupo, efeito, resiste };
}

// Todas as condições, com o grupo, o efeito em uma frase e o atributo do teste.
//
// Livro: "Resistindo às Condições" e "Condições".
export const CONDICOES: Readonly<Record<CondicaoEnum, Condicao>> = {
    [CondicaoEnum.SANGRAMENTO]: criarCondicao(
        "Sangramento", "FISICA",
        "Perde Vida no início do turno: 1 dado Físico por acúmulo.", VIGOR,
    ),
    [CondicaoEnum.EM_CHAMAS]: criarCondicao(
        "Em Chamas", "FISICA",
        "Perde Vida no início do turno: 1 dado Químico de Fogo por acúmulo. Uma ação de "
            + "movimento tira 1 acúmulo.", DESTREZA,
    ),
    [CondicaoEnum.ENVENENADO]: criarCondicao(
        "Envenenado", "FISICA",
        "Perde Vida no início do turno: 1 dado Químico Tóxico por acúmulo.", VIGOR,
    ),
    [CondicaoEnum.CORROIDO]: criarCondicao(
        "Corroído", "FISICA",
        "Perde Vida no início do turno: 1 dado Químico Ácido por acúmulo. Cada acúmulo "
            + "tira 1 da resistência ao tipo do golpe que o aplicou.", DESTREZA,
    ),
    [CondicaoEnum.ATORDOADO]: criarCondicao(
        "Atordoado", "FISICA",
        "−1 dado em todos os testes.", VIGOR,
    ),
    [CondicaoEnum.ELETRIFICADO]: criarCondicao(
        "Eletrificado", "FISICA",
        "Não pode Esquivar.", VIGOR,
    ),
    [CondicaoEnum.ENRIJECIDO]: criarCondicao(
        "Enrijecido", "FISICA",
        "−2 m de deslocamento.", FORCA,
    ),
    [CondicaoEnum.IMOBILIZADO]: criarCondicao(
        "Imobilizado", "FISICA",
        "Não se desloca, não ataca e não reage. Só pode gastar a ação de movimento para "
            + "tentar se soltar.", LUTA, FORCA,
    ),
    [CondicaoEnum.VULNERAVEL]: criarCondicao(
        "Vulnerável", "FISICA",
        "Não pode reagir e perde 5 de Defesa.",
    ),
    [CondicaoEnum.EXPOSTO]: criarCondicao(
        "Exposto", "FISICA",
        "Pode reagir, mas perde 2 de Defesa.",
    ),
    [CondicaoEnum.FLANQUEANDO]: criarCondicao(
        "Flanqueando", null,
        "Os ataques corpo a corpo contra o alvo causam +1 dado da base da arma.",
    ),
    [CondicaoEnum.FRAGIL]: criarCondicao(
        "Frágil", "FISICA",
        "Todo golpe com base que recebe causa +1 dado da base de quem ataca.",
    ),
    [CondicaoEnum.ABALADO]: criarCondicao(
        "Abalado", "MENTAL",
        "−1 dado nos testes de atributos mentais.", VONTADE,
    ),
    [CondicaoEnum.AGARRADO]: criarCondicao(
        "Agarrado", "FISICA",
        "Não se desloca nem ataca, e ainda pode reagir. Só pode gastar a ação de movimento "
            + "para tentar se soltar.", LUTA, FORCA,
    ),
    [CondicaoEnum.BREU]: criarCondicao(
        "Breu", null,
        "−1 dado em Luta, Pontaria, Medicina e Sentidos pela visão.",
    ),
    [CondicaoEnum.CAIDO]: criarCondicao(
        "Caído", "FISICA",
        "Fica Exposto. Levantar gasta a ação de movimento.",
    ),
    [CondicaoEnum.CANSADO]: criarCondicao(
        "Cansado", "FISICA",
        "−1 dado nos testes de atributos físicos.",
    ),
    [CondicaoEnum.ENLOUQUECIDO]: criarCondicao(
        "Enlouquecido", "MENTAL",
        "Faz uma só ação no turno e só pode Esquivar. Fica Abalado e Exposto.",
    ),
    [CondicaoEnum.ESCURIDAO]: criarCondicao(
        "Escuridão", null,
        "−2 dados em Luta, Pontaria, Medicina e Sentidos pela visão. Não pode Mirar.",
    ),
    [CondicaoEnum.CEGO]: criarCondicao(
        "Cego", "FISICA",
        "−2 dados em Luta, Pontaria, Medicina e Sentidos pela visão. Não pode Mirar.",
    ),
    [CondicaoEnum.FURTIVO]: criarCondicao(
        "Furtivo", null,
        "Os inimigos não sabem onde ele está.",
    ),
    [CondicaoEnum.HESITANTE]: criarCondicao(
        "Hesitante", "MENTAL",
        "Não reage e faz só uma ação, padrão ou de movimento.", VONTADE,
    ),
    [CondicaoEnum.INCONSCIENTE]: criarCondicao(
        "Inconsciente", null,
        "Não pode agir e fica Vulnerável.",
    ),
    [CondicaoEnum.LENTO]: criarCondicao(
        "Lento", "FISICA",
        "O deslocamento cai pela metade.",
    ),
    [CondicaoEnum.SOBRECARREGADO]: criarCondicao(
        "Sobrecarregado", null,
        "Fica Exposto e Lento, e perde 2 dados em Luta, Força, Vigor, Destreza, Pontaria e "
            + "Medicina.",
    ),
    [CondicaoEnum.SURDO]: criarCondicao(
        "Surdo", "FISICA",
        "Não ouve: a audição não conta na percepção.",
    ),
    [CondicaoEnum.MACHUCADO]: criarCondicao(
        "Machucado", null,
        "Está com menos da metade da Vida. É só um marcador.",
    ),
    [CondicaoEnum.MORRENDO]: criarCondicao(
        "Morrendo", null,
        "Fica Inconsciente e testa Vigor a cada turno. Falhar é morrer.",
    ),
};

// Como o livro separa as condições.
//
// Livro: "Condições de Dano", "Condições de Controle", "Defesa e Dano" e "Outras Condições".
export const GRUPOS_CONDICOES: readonly {
    readonly nome: string;
    readonly condicoes: readonly CondicaoEnum[];
}[] = [
    {
        nome: "De dano",
        condicoes: [
            CondicaoEnum.SANGRAMENTO, CondicaoEnum.EM_CHAMAS, CondicaoEnum.ENVENENADO,
            CondicaoEnum.CORROIDO,
        ],
    },
    {
        nome: "De controle",
        condicoes: [
            CondicaoEnum.ATORDOADO, CondicaoEnum.ELETRIFICADO, CondicaoEnum.ENRIJECIDO,
            CondicaoEnum.IMOBILIZADO,
        ],
    },
    {
        nome: "Defesa e dano",
        condicoes: [
            CondicaoEnum.VULNERAVEL, CondicaoEnum.EXPOSTO, CondicaoEnum.FLANQUEANDO,
            CondicaoEnum.FRAGIL,
        ],
    },
    {
        nome: "Outras",
        condicoes: [
            CondicaoEnum.ABALADO, CondicaoEnum.AGARRADO, CondicaoEnum.BREU, CondicaoEnum.CAIDO,
            CondicaoEnum.CANSADO, CondicaoEnum.CEGO, CondicaoEnum.ENLOUQUECIDO,
            CondicaoEnum.ESCURIDAO, CondicaoEnum.FURTIVO, CondicaoEnum.HESITANTE,
            CondicaoEnum.INCONSCIENTE, CondicaoEnum.LENTO, CondicaoEnum.SURDO,
            CondicaoEnum.MACHUCADO, CondicaoEnum.SOBRECARREGADO, CondicaoEnum.MORRENDO,
        ],
    },
];

// Condições que vêm junto com outra.
export const CONDICOES_JUNTO: Readonly<Partial<Record<CondicaoEnum, readonly CondicaoEnum[]>>> = {
    [CondicaoEnum.CAIDO]: [CondicaoEnum.EXPOSTO],
    [CondicaoEnum.SOBRECARREGADO]: [CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO],
    [CondicaoEnum.ENLOUQUECIDO]: [CondicaoEnum.ABALADO, CondicaoEnum.EXPOSTO],
    [CondicaoEnum.INCONSCIENTE]: [CondicaoEnum.VULNERAVEL],
    [CondicaoEnum.MORRENDO]: [CondicaoEnum.INCONSCIENTE],
};

// O que Morrendo traz para quem acordou com um crítico.
export const JUNTO_ACORDADO: readonly CondicaoEnum[] = [CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO];

// O que cada uma tira da Defesa.
export const DEFESA_PERDIDA: Readonly<Partial<Record<CondicaoEnum, number>>> = {
    [CondicaoEnum.EXPOSTO]: -2,
    [CondicaoEnum.VULNERAVEL]: -5,
};

// O que o Enrijecido tira do deslocamento.
export const METROS_ENRIJECIDO = -2;

// Testes que dependem da visão. O de Sentidos só entra quando é pela visão.
export const TESTES_VISAO: readonly AtributoEnum[] = [LUTA, PONTARIA, MEDICINA, SENTIDOS];

// As que atrapalham a visão, da pior para a mais leve.
export const CONDICOES_VISAO: readonly CondicaoEnum[] = [
    CondicaoEnum.CEGO, CondicaoEnum.ESCURIDAO, CondicaoEnum.BREU,
];

// Dados que uma condição tira, e de quais testes.
export interface PerdaDados {
    readonly dados: number;
    readonly atributos: readonly AtributoEnum[];
}

export const DADOS_PERDIDOS: Readonly<Partial<Record<CondicaoEnum, PerdaDados>>> = {
    [CondicaoEnum.ATORDOADO]: { dados: -1, atributos: ATRIBUTOS },
    [CondicaoEnum.ABALADO]: { dados: -1, atributos: ATRIBUTOS_MENTAIS },
    [CondicaoEnum.CANSADO]: { dados: -1, atributos: ATRIBUTOS_FISICOS },
    [CondicaoEnum.BREU]: { dados: -1, atributos: TESTES_VISAO },
    [CondicaoEnum.ESCURIDAO]: { dados: -2, atributos: TESTES_VISAO },
    [CondicaoEnum.CEGO]: { dados: -2, atributos: TESTES_VISAO },
    [CondicaoEnum.SOBRECARREGADO]: {
        dados: -2, atributos: [LUTA, FORCA, VIGOR, DESTREZA, PONTARIA, MEDICINA],
    },
};
