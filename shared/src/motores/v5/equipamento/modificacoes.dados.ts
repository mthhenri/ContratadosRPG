import { CategoriaItemEnum, ItemEnum, ModificacaoEnum } from "../enums";

export const NOME_MODIFICACAO: Readonly<Record<ModificacaoEnum, string>> = {
    [ModificacaoEnum.PESADA]: "Pesada",
    [ModificacaoEnum.REFORCADA]: "Reforçada",
    [ModificacaoEnum.LETAL]: "Letal",
    [ModificacaoEnum.PLASMA]: "Plasma",
    [ModificacaoEnum.EXPLOSIVA]: "Explosiva",
    [ModificacaoEnum.ACIDA]: "Ácida",
    [ModificacaoEnum.CRIOGENICA]: "Criogênica",
    [ModificacaoEnum.GALVANICA]: "Galvânica",
    [ModificacaoEnum.SANGRAMENTO]: "Sangramento",
    [ModificacaoEnum.VENENOSA]: "Venenosa",
    [ModificacaoEnum.FERVENTE]: "Fervente",
    [ModificacaoEnum.CAUSTICA]: "Cáustica",
    [ModificacaoEnum.ATORDOANTE]: "Atordoante",
    [ModificacaoEnum.ELETRIFICADA]: "Eletrificada",
    [ModificacaoEnum.AKIMBO]: "Akimbo",
    [ModificacaoEnum.BALANCEADA]: "Balanceada",
    [ModificacaoEnum.EMPUNHADURA_SOFISTICADA]: "Empunhadura Sofisticada",
    [ModificacaoEnum.LACERANTE]: "Lacerante",
    [ModificacaoEnum.TATICA]: "Tática",
    [ModificacaoEnum.VELOZ]: "Veloz",
    [ModificacaoEnum.FURTIVA]: "Furtiva",
    [ModificacaoEnum.POTENTE]: "Potente",
    [ModificacaoEnum.DETONANTE]: "Detonante",
    [ModificacaoEnum.ESTILHACOS]: "Estilhaços",
    [ModificacaoEnum.ATORDOAMENTO]: "Atordoamento",
    [ModificacaoEnum.ADESIVA]: "Adesiva",
    [ModificacaoEnum.AERODINAMICA]: "Aerodinâmica",
    [ModificacaoEnum.ESTABILIZADA]: "Estabilizada",
    [ModificacaoEnum.PERSISTENTE]: "Persistente",
    [ModificacaoEnum.POSICIONAVEL]: "Posicionável",
    [ModificacaoEnum.POTENCIA]: "Potência",
    [ModificacaoEnum.CALIBRE]: "Calibre",
    [ModificacaoEnum.MIRA_LASER]: "Mira Laser",
    [ModificacaoEnum.MIRA_DOT]: "Mira Dot",
    [ModificacaoEnum.ALCANCE]: "Alcance",
    [ModificacaoEnum.SILENCIADA]: "Silenciada",
    [ModificacaoEnum.INSTAVEL]: "Instável",
    [ModificacaoEnum.POLVORA_DENSA]: "Pólvora Densa",
    [ModificacaoEnum.MUNICAO_EXTRA]: "Munição Extra",
    [ModificacaoEnum.INCENDIARIA]: "Incendiária",
    [ModificacaoEnum.PONTA_OCA]: "Ponta Oca",
    [ModificacaoEnum.TOXICA]: "Tóxica",
    [ModificacaoEnum.CONGELANTE]: "Congelante",
    [ModificacaoEnum.SUPRESSORA]: "Supressora",
    [ModificacaoEnum.SELANTE]: "Selante",
    [ModificacaoEnum.PERFURANTE]: "Perfurante",
    [ModificacaoEnum.BLINDADA]: "Blindada",
    [ModificacaoEnum.REVESTIDA]: "Revestida",
    [ModificacaoEnum.HAZMAT]: "Hazmat",
    [ModificacaoEnum.ANTIBOMBAS]: "Antibombas",
    [ModificacaoEnum.AJUSTADA]: "Ajustada",
    [ModificacaoEnum.REVESTIMENTO_COGNITIVO]: "Revestimento Cognitivo",
    [ModificacaoEnum.SINTONIZADOR_NEURAL]: "Sintonizador Neural",
    [ModificacaoEnum.CAMUFLADA]: "Camuflada",
    [ModificacaoEnum.ISOLANTE]: "Isolante",
    [ModificacaoEnum.DISFARCADA]: "Disfarçada",
    [ModificacaoEnum.COMBATIVO]: "Combativo",
    [ModificacaoEnum.ARREMESSO]: "Arremesso",
    [ModificacaoEnum.ESPINHOS]: "Espinhos",
    [ModificacaoEnum.FAZ_PARTE]: "Faz Parte",
    [ModificacaoEnum.COMPARTIMENTOS_EXTRAS]: "Compartimentos Extras",
    [ModificacaoEnum.CAMADAS_EXTRAS]: "Camadas Extras",
    [ModificacaoEnum.BOLSO_TATICO]: "Bolso Tático",
    [ModificacaoEnum.COMPARTIMENTO_MEDICO]: "Compartimento Médico",
    [ModificacaoEnum.COMPARTIMENTO_OPERACIONAL]: "Compartimento Operacional",
};

// Quantos empilhamentos uma modificação aceita e com quais ela não convive.
export interface LimitesModificacao {
    // Empilhamentos que a compra já ocupa.
    readonly inicial: number;

    readonly maximo: number;
    readonly bloqueia: readonly ModificacaoEnum[];
}

export type ModificacoesCategoria = Readonly<Partial<Record<ModificacaoEnum, LimitesModificacao>>>;

/** No livro, ■■□ começa em 2 e vai até 3. */
function definir(
    inicial: number, maximo: number, bloqueia: readonly ModificacaoEnum[] = [],
): LimitesModificacao {
    return { inicial, maximo, bloqueia };
}

// Modificações por categoria. A troca de tipo bloqueia as outras trocas da mesma categoria.
//
// Livro: "Modificações" e as listas de cada categoria.
export const MODIFICACOES: Readonly<Record<CategoriaItemEnum, ModificacoesCategoria>> = {
    [CategoriaItemEnum.CORPO_A_CORPO]: {
        [ModificacaoEnum.PESADA]: definir(2, 3, [
            ModificacaoEnum.TATICA, ModificacaoEnum.VELOZ, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.REFORCADA]: definir(1, 3),
        [ModificacaoEnum.LETAL]: definir(1, 3),
        [ModificacaoEnum.PLASMA]: definir(2, 3, [
            ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA, ModificacaoEnum.CRIOGENICA,
            ModificacaoEnum.GALVANICA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.EXPLOSIVA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.ACIDA, ModificacaoEnum.CRIOGENICA,
            ModificacaoEnum.GALVANICA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.ACIDA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.CRIOGENICA,
            ModificacaoEnum.GALVANICA,
        ]),
        [ModificacaoEnum.CRIOGENICA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA,
            ModificacaoEnum.GALVANICA,
        ]),
        [ModificacaoEnum.GALVANICA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA,
            ModificacaoEnum.CRIOGENICA,
        ]),
        [ModificacaoEnum.SANGRAMENTO]: definir(1, 3),
        [ModificacaoEnum.VENENOSA]: definir(1, 3),
        [ModificacaoEnum.FERVENTE]: definir(1, 3),
        [ModificacaoEnum.CAUSTICA]: definir(1, 3),
        [ModificacaoEnum.ATORDOANTE]: definir(1, 3),
        [ModificacaoEnum.ELETRIFICADA]: definir(1, 3),
        [ModificacaoEnum.AKIMBO]: definir(1, 1),
        [ModificacaoEnum.BALANCEADA]: definir(1, 1),
        [ModificacaoEnum.EMPUNHADURA_SOFISTICADA]: definir(1, 3),
        [ModificacaoEnum.LACERANTE]: definir(1, 3),
        [ModificacaoEnum.TATICA]: definir(1, 1, [
            ModificacaoEnum.PESADA,
        ]),
        [ModificacaoEnum.VELOZ]: definir(1, 2, [
            ModificacaoEnum.PESADA,
        ]),
        [ModificacaoEnum.FURTIVA]: definir(1, 2, [
            ModificacaoEnum.PESADA, ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA,
        ]),
    },
    [CategoriaItemEnum.EXPLOSIVO]: {
        [ModificacaoEnum.POTENTE]: definir(1, 3),
        [ModificacaoEnum.DETONANTE]: definir(1, 3),
        [ModificacaoEnum.ESTILHACOS]: definir(2, 3),
        [ModificacaoEnum.ATORDOAMENTO]: definir(1, 3),
        [ModificacaoEnum.CAUSTICA]: definir(1, 3),
        [ModificacaoEnum.ADESIVA]: definir(1, 3, [
            ModificacaoEnum.POSICIONAVEL,
        ]),
        [ModificacaoEnum.AERODINAMICA]: definir(1, 3, [
            ModificacaoEnum.POSICIONAVEL,
        ]),
        [ModificacaoEnum.ESTABILIZADA]: definir(1, 3),
        [ModificacaoEnum.PERSISTENTE]: definir(1, 2),
        [ModificacaoEnum.POSICIONAVEL]: definir(1, 3, [
            ModificacaoEnum.ADESIVA, ModificacaoEnum.AERODINAMICA,
        ]),
    },
    [CategoriaItemEnum.ARMA_DE_FOGO]: {
        [ModificacaoEnum.POTENCIA]: definir(2, 3),
        [ModificacaoEnum.CALIBRE]: definir(1, 3),
        [ModificacaoEnum.PLASMA]: definir(2, 3, [
            ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA, ModificacaoEnum.ESTILHACOS,
            ModificacaoEnum.SILENCIADA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.EXPLOSIVA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.ACIDA, ModificacaoEnum.ESTILHACOS,
            ModificacaoEnum.SILENCIADA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.ACIDA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ESTILHACOS,
        ]),
        [ModificacaoEnum.ESTILHACOS]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA,
        ]),
        [ModificacaoEnum.AKIMBO]: definir(1, 1),
        [ModificacaoEnum.MIRA_LASER]: definir(1, 1),
        [ModificacaoEnum.MIRA_DOT]: definir(1, 3),
        [ModificacaoEnum.ALCANCE]: definir(2, 2),
        [ModificacaoEnum.TATICA]: definir(1, 1),
        [ModificacaoEnum.SILENCIADA]: definir(1, 1, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA,
        ]),
        [ModificacaoEnum.FURTIVA]: definir(1, 2, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA,
        ]),
    },
    [CategoriaItemEnum.MUNICAO]: {
        [ModificacaoEnum.INSTAVEL]: definir(1, 3, [
            ModificacaoEnum.POLVORA_DENSA,
        ]),
        [ModificacaoEnum.POLVORA_DENSA]: definir(1, 3, [
            ModificacaoEnum.INSTAVEL,
        ]),
        [ModificacaoEnum.MUNICAO_EXTRA]: definir(2, 3),
        [ModificacaoEnum.INCENDIARIA]: definir(1, 3),
        [ModificacaoEnum.PONTA_OCA]: definir(1, 3),
        [ModificacaoEnum.TOXICA]: definir(1, 3),
        [ModificacaoEnum.CAUSTICA]: definir(1, 3),
        [ModificacaoEnum.ATORDOANTE]: definir(1, 3),
        [ModificacaoEnum.ELETRIFICADA]: definir(1, 3),
        [ModificacaoEnum.CONGELANTE]: definir(1, 3),
        [ModificacaoEnum.SUPRESSORA]: definir(2, 3),
        [ModificacaoEnum.SELANTE]: definir(1, 3),
        [ModificacaoEnum.PERFURANTE]: definir(1, 3),
    },
    [CategoriaItemEnum.PROTECAO]: {
        [ModificacaoEnum.BLINDADA]: definir(2, 3, [
            ModificacaoEnum.REVESTIDA, ModificacaoEnum.AJUSTADA, ModificacaoEnum.CAMUFLADA,
        ]),
        [ModificacaoEnum.REVESTIDA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.CAMUFLADA,
        ]),
        [ModificacaoEnum.HAZMAT]: definir(1, 3),
        [ModificacaoEnum.ANTIBOMBAS]: definir(1, 3),
        [ModificacaoEnum.AJUSTADA]: definir(2, 3, [
            ModificacaoEnum.BLINDADA,
        ]),
        [ModificacaoEnum.REVESTIMENTO_COGNITIVO]: definir(1, 3),
        [ModificacaoEnum.SINTONIZADOR_NEURAL]: definir(1, 2),
        [ModificacaoEnum.CAMUFLADA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.REVESTIDA,
        ]),
    },
    [CategoriaItemEnum.ESCUDO]: {
        [ModificacaoEnum.AKIMBO]: definir(1, 1),
        [ModificacaoEnum.BLINDADA]: definir(2, 3, [
            ModificacaoEnum.REVESTIDA, ModificacaoEnum.DISFARCADA, ModificacaoEnum.AJUSTADA,
        ]),
        [ModificacaoEnum.REVESTIDA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.DISFARCADA,
        ]),
        [ModificacaoEnum.ANTIBOMBAS]: definir(1, 3),
        [ModificacaoEnum.ISOLANTE]: definir(1, 3),
        [ModificacaoEnum.DISFARCADA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.REVESTIDA, ModificacaoEnum.ESPINHOS,
        ]),
        [ModificacaoEnum.AJUSTADA]: definir(2, 2, [
            ModificacaoEnum.BLINDADA,
        ]),
        [ModificacaoEnum.COMBATIVO]: definir(1, 1),
        [ModificacaoEnum.ARREMESSO]: definir(1, 2),
        [ModificacaoEnum.ESPINHOS]: definir(1, 3, [
            ModificacaoEnum.DISFARCADA,
        ]),
    },
    [CategoriaItemEnum.EXOTICO]: {
        [ModificacaoEnum.FAZ_PARTE]: definir(2, 2),
    },
    [CategoriaItemEnum.ARMAZENAMENTO]: {
        [ModificacaoEnum.COMPARTIMENTOS_EXTRAS]: definir(1, 3),
        [ModificacaoEnum.CAMADAS_EXTRAS]: definir(1, 3),
        [ModificacaoEnum.BOLSO_TATICO]: definir(1, 3),
        [ModificacaoEnum.COMPARTIMENTO_MEDICO]: definir(2, 2),
        [ModificacaoEnum.COMPARTIMENTO_OPERACIONAL]: definir(2, 2),
    },
    [CategoriaItemEnum.OPERACIONAL]: {},
    [CategoriaItemEnum.MEDICINAL]: {},
};

// Os itens de uma mão que podem virar um par.
//
// Livro: "Akimbo".
export const ACEITAM_AKIMBO: readonly ItemEnum[] = [
    ItemEnum.ARMA_LEVE, ItemEnum.ARMA_MEDIANA, ItemEnum.PISTOLA, ItemEnum.SUBMETRALHADORA,
    ItemEnum.ESCUDO_LEVE, ItemEnum.ESCUDO_MEDIO,
];

// Os itens que só aceitam parte da lista da categoria.
//
// Livro: "Exóticos" (Bazuca) e "Armazenamento" (Pochete).
export const LISTA_PROPRIA: Readonly<Partial<Record<ItemEnum, readonly ModificacaoEnum[]>>> = {
    [ItemEnum.BAZUCA]: [
        ModificacaoEnum.MIRA_LASER, ModificacaoEnum.MIRA_DOT, ModificacaoEnum.ALCANCE,
        ModificacaoEnum.TATICA,
    ],
    [ItemEnum.POCHETE]: [ModificacaoEnum.BOLSO_TATICO],
    [ItemEnum.SUCATA_DE_EXPLOSIVOS]: [],
};

// Quanto custa cada compra de modificação, pela categoria do item.
//
// Livro: "Custo, Peso e Aplicação em Campo".
export const PRECO_MODIFICACAO: Readonly<Partial<Record<CategoriaItemEnum, number>>> = {
    [CategoriaItemEnum.CORPO_A_CORPO]: 500,
    [CategoriaItemEnum.ARMA_DE_FOGO]: 500,
    [CategoriaItemEnum.EXOTICO]: 500,
    [CategoriaItemEnum.PROTECAO]: 500,
    [CategoriaItemEnum.ESCUDO]: 500,
    [CategoriaItemEnum.ARMAZENAMENTO]: 300,
    [CategoriaItemEnum.EXPLOSIVO]: 250,
    [CategoriaItemEnum.MUNICAO]: 100,
};

// Quanto pesa cada empilhamento, salvo os da tabela de baixo.
export const PESO_MODIFICACAO = 0.2;

// O que cada empilhamento pesa quando a descrição diz outra coisa.
export const PESO_PROPRIO: Readonly<Partial<Record<ModificacaoEnum, number>>> = {
    [ModificacaoEnum.BLINDADA]: 0.5,
    [ModificacaoEnum.PESADA]: 0.5,

    // Já entra no peso dobrado do par.
    [ModificacaoEnum.AKIMBO]: 0,

    // Estas aliviam o item no lugar de pesar.
    [ModificacaoEnum.FURTIVA]: 0,
    [ModificacaoEnum.CAMUFLADA]: 0,
    [ModificacaoEnum.DISFARCADA]: 0,
};

// Qual Compartimento da mochila corta o peso de cada categoria.
//
// Livro: "Armazenamento".
export const COMPARTIMENTOS: Readonly<Partial<Record<CategoriaItemEnum, ModificacaoEnum>>> = {
    [CategoriaItemEnum.MEDICINAL]: ModificacaoEnum.COMPARTIMENTO_MEDICO,
    [CategoriaItemEnum.OPERACIONAL]: ModificacaoEnum.COMPARTIMENTO_OPERACIONAL,
};

// As que têm um número para o Sobrecarregar dobrar em qualquer empilhamento.
//
// Livro: "Engenheiro" (Sobrecarregar).
export const COM_NUMERO: readonly ModificacaoEnum[] = [
    ModificacaoEnum.POTENCIA, ModificacaoEnum.PESADA, ModificacaoEnum.CALIBRE,
    ModificacaoEnum.REFORCADA, ModificacaoEnum.LETAL, ModificacaoEnum.BALANCEADA,
    ModificacaoEnum.MIRA_LASER, ModificacaoEnum.EMPUNHADURA_SOFISTICADA, ModificacaoEnum.MIRA_DOT,
    ModificacaoEnum.LACERANTE, ModificacaoEnum.ALCANCE, ModificacaoEnum.TATICA,
    ModificacaoEnum.POTENTE, ModificacaoEnum.DETONANTE, ModificacaoEnum.ADESIVA,
    ModificacaoEnum.AERODINAMICA, ModificacaoEnum.ESTABILIZADA, ModificacaoEnum.PERSISTENTE,
];

// As que só dão um número, na DT ou no alcance, do 2º empilhamento em diante.
export const COM_NUMERO_NO_SEGUNDO: readonly ModificacaoEnum[] = [
    ModificacaoEnum.SANGRAMENTO, ModificacaoEnum.VENENOSA, ModificacaoEnum.FERVENTE,
    ModificacaoEnum.CAUSTICA, ModificacaoEnum.ATORDOANTE, ModificacaoEnum.ATORDOAMENTO,
    ModificacaoEnum.ELETRIFICADA, ModificacaoEnum.POSICIONAVEL,
];
