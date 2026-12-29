import { AmplificadorEnum, AtributoEnum, CondicaoEnum } from "../enums";

// O que o motor precisa saber de um amplificador.
export interface Amplificador {
    readonly nome: string;

    // Atributos cujo teste falho ele refaz.
    readonly refaz?: readonly AtributoEnum[];
}

// Em D$. Livro: "Amplificadores", "Compra e Venda".
export const PRECO_AMPLIFICADOR = 3000;
export const VENDA_AMPLIFICADOR = 2000;

// O amplificador Defesa soma isto contra um ataque, depois de ver o resultado.
export const BONUS_AMPLIFICADOR_DEFESA = 5;

// Livro: "Lista de Amplificadores".
export const AMPLIFICADORES: Readonly<Record<AmplificadorEnum, Amplificador>> = {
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

// O que o 1D6 dá a quem repete um amplificador na cena, do 1 ao 6. O 6 não dá nada.
//
// Livro: "Usando um Amplificador".
export const CONDICOES_REPETICAO: readonly (CondicaoEnum | null)[] = [
    CondicaoEnum.INCONSCIENTE, CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO, CondicaoEnum.CANSADO,
    CondicaoEnum.ABALADO, null,
];
