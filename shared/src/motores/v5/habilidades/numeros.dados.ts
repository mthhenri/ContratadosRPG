import { AtributoEnum, HabilidadeEnum } from "../enums";

const H = HabilidadeEnum;
const {
    DESTREZA, FORCA, INTELECTO, PONTARIA, SOCIAL, VIGOR, VONTADE,
} = AtributoEnum;

// O que entra na soma de um número. "ATAQUE" é o atributo do teste do ataque, seja ele qual for.
export type ParteSoma =
    | { readonly atributo: AtributoEnum | "ATAQUE"; readonly vezes?: number }
    | { readonly metadeAtributo: AtributoEnum }
    | { readonly nivel: "INTEIRO" | "METADE" }
    | { readonly fixo: number };

// Um número da habilidade, com o nome que a ficha mostra e o que ele soma.
export interface NumeroSomado {
    readonly rotulo: string;
    readonly soma: readonly ParteSoma[];
}

// Os números que são só uma soma. Os que rolam dados ou têm outra conta estão em
// `calculador-habilidade.ts`.
//
// Livro: "Classes e Arquétipos", "Subclasse: Experimentos" e "Habilidades Gerais".
export const NUMEROS_SOMADOS: Readonly<Partial<Record<HabilidadeEnum, readonly NumeroSomado[]>>> = {
    // Combatente e os arquétipos dele.
    [H.COURO_GROSSO]: [
        { rotulo: "Reduz o dano em", soma: [{ atributo: VIGOR }, { nivel: "METADE" }] },
    ],
    [H.GOLPE_ESMAGADOR]: [
        { rotulo: "Ignora de resistência", soma: [{ atributo: "ATAQUE", vezes: 3 }] },
    ],
    [H.RUPTURA]: [
        { rotulo: "A resistência cai", soma: [{ atributo: "ATAQUE" }] },
        { rotulo: "No crítico", soma: [{ atributo: "ATAQUE", vezes: 2 }] },
    ],
    [H.FORCA_BRUTA]: [{ rotulo: "Soma ao dano", soma: [{ atributo: FORCA, vezes: 2 }] }],
    [H.PISTOLEIRO]: [{ rotulo: "Soma ao dano", soma: [{ atributo: DESTREZA, vezes: 2 }] }],
    [H.VIGILIA]: [{ rotulo: "Raio em metros", soma: [{ atributo: PONTARIA }, { fixo: -1 }] }],

    // Especialista e os arquétipos dele.
    [H.INTERFERENCIA_CALCULADA]: [
        { rotulo: "Soma à Defesa do aliado", soma: [{ metadeAtributo: INTELECTO }] },
    ],
    [H.REFORCO]: [
        { rotulo: "Resistência na proteção", soma: [{ metadeAtributo: INTELECTO }] },
    ],

    // Suporte e os arquétipos dele.
    [H.INCENTIVO]: [{ rotulo: "Repassa até", soma: [{ atributo: SOCIAL, vezes: 2 }] }],
    [H.AUTOPRESERVACAO]: [{ rotulo: "Soma à Defesa", soma: [{ atributo: VONTADE }] }],
    [H.ANALISE_TATICA]: [{ rotulo: "Dura em turnos", soma: [{ atributo: INTELECTO }] }],
    [H.EXTRAIR_POTENCIAL]: [{ rotulo: "Dura em turnos", soma: [{ atributo: INTELECTO }] }],

    // Experimentos.
    [H.MUSCULATURA_DE_IMPACTO]: [{ rotulo: "Fúria máxima", soma: [{ atributo: VIGOR }] }],
    [H.ARREMESSO_BRUTAL]: [{ rotulo: "Metros", soma: [{ atributo: FORCA }] }],
    [H.CARAPACA_EXCESSIVA]: [
        { rotulo: "Vida extra máxima", soma: [{ atributo: VIGOR, vezes: 5 }] },
    ],
    [H.SALTO_BESTIAL]: [{ rotulo: "Altura em metros", soma: [{ atributo: FORCA }] }],
    [H.MEMORIA_PERFEITA]: [{ rotulo: "Dados guardados", soma: [{ atributo: INTELECTO }] }],
    [H.COLAPSO]: [{ rotulo: "Fraqueza", soma: [{ atributo: INTELECTO }, { fixo: 1 }] }],
    [H.EXOESQUELETO]: [
        { rotulo: "Resistência a Físico e Balístico", soma: [{ atributo: VIGOR }, { fixo: 2 }] },
    ],
    [H.MUTAVEL]: [
        { rotulo: "Resistência e Fraqueza do Corpo", soma: [{ atributo: VIGOR, vezes: 2 }] },
    ],

    // Gerais.
    [H.EVASAO]: [
        { rotulo: "Reduz o dano em", soma: [{ atributo: DESTREZA }, { nivel: "METADE" }] },
    ],
    [H.ESFORCO_EXTRA]: [{ rotulo: "Bônus até", soma: [{ nivel: "METADE" }] }],
    [H.REPOSICIONAR]: [{ rotulo: "Metros", soma: [{ metadeAtributo: DESTREZA }] }],
    [H.RESISTIR_A_DOR]: [
        { rotulo: "Resistência a dano", soma: [{ atributo: VIGOR }] },
        { rotulo: "Machucado", soma: [{ atributo: VIGOR, vezes: 2 }] },
    ],
    [H.SANGUE_FRIO]: [{ rotulo: "Perde de Vida", soma: [{ fixo: 2 }, { nivel: "INTEIRO" }] }],
};

// O atributo da DT que o alvo testa.
export const ATRIBUTO_DT: Readonly<Partial<Record<HabilidadeEnum, AtributoEnum>>> = {
    [H.ARREMESSO_BRUTAL]: FORCA,
    [H.COLAPSO]: INTELECTO,
    [H.DESCARGA_ELETRICA]: INTELECTO,
    [H.PANE]: INTELECTO,
    [H.ESTATICA]: INTELECTO,
    [H.CARTA_NA_MESA]: SOCIAL,
};
