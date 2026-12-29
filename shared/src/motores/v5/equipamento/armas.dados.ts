import type { DadoDto as Dado } from "../comum";
import {
    AlcanceEnum, AtributoEnum, CategoriaItemEnum, CondicaoEnum, ItemEnum, SubtipoDanoEnum,
    TipoDanoEnum,
} from "../enums";

// O tipo de um dano, com o subtipo quando existe.
export interface TipoDanoCompleto {
    readonly tipo: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

// A condição que o item aplica de fábrica.
export interface CondicaoFabrica {
    readonly condicao: CondicaoEnum;
    readonly turnos?: number;
}

// Arma corpo a corpo, de fogo ou exótica. O Acessório de Combate e a Bazuca têm conta própria.
export interface ArmaLoja {
    // De que categoria vêm as modificações e o dano dela. Só muda alguma coisa na exótica.
    readonly referencia: CategoriaItemEnum.CORPO_A_CORPO | CategoriaItemEnum.ARMA_DE_FOGO;

    readonly base: Dado;
    readonly tipo: TipoDanoCompleto;
    readonly atributoDano?: AtributoEnum;
    readonly alcance: AlcanceEnum;
    readonly municao?: ItemEnum;
    readonly condicao?: CondicaoFabrica;
}

export interface ExplosivoLoja {
    // Vazio na Fumaça, que não causa dano.
    readonly base: Dado | null;
    readonly tipo: TipoDanoCompleto | null;

    // Vazio no Míssil: o livro não informa o alcance da Bazuca.
    readonly alcance: AlcanceEnum | null;

    readonly raio: number;
    readonly condicao?: CondicaoFabrica;
    readonly dadosReacaoAlvo?: number;

    // Turnos em que a área continua.
    readonly turnosArea?: number;

    // DT de Intelecto para montar com Sucata. Vazia em quem não pode ser montado.
    readonly dtMontagem?: number;
}

export interface EscudoLoja {
    // Resistência a Físico e a Balístico.
    readonly resistencia: number;

    readonly golpe: Dado;
    readonly base: Dado;
}

const { CORPO_A_CORPO, ARMA_DE_FOGO } = CategoriaItemEnum;
const BALISTICO: TipoDanoCompleto = { tipo: TipoDanoEnum.BALISTICO };
const FISICO: TipoDanoCompleto = { tipo: TipoDanoEnum.FISICO };
const EXPLOSAO: TipoDanoCompleto = { tipo: TipoDanoEnum.EXPLOSAO };
const FOGO: TipoDanoCompleto = { tipo: TipoDanoEnum.QUIMICO, subtipo: SubtipoDanoEnum.FOGO };
export const FISICO_IMPACTO: TipoDanoCompleto = {
    tipo: TipoDanoEnum.FISICO, subtipo: SubtipoDanoEnum.IMPACTO,
};

// Armas com base própria. Uma arma corpo a corpo tem o subtipo Físico escolhido na compra.
//
// Livro: "Corpo a Corpo", "Armas de Fogo" e "Exóticos".
export const ARMAS: Readonly<Partial<Record<ItemEnum, ArmaLoja>>> = {
    [ItemEnum.ARMA_LEVE]: {
        referencia: CORPO_A_CORPO, base: { quantidade: 2, faces: 3 }, tipo: FISICO,
        atributoDano: AtributoEnum.DESTREZA, alcance: AlcanceEnum.CORPO_A_CORPO,
    },
    [ItemEnum.ARMA_MEDIANA]: {
        referencia: CORPO_A_CORPO, base: { quantidade: 2, faces: 6 }, tipo: FISICO,
        atributoDano: AtributoEnum.FORCA, alcance: AlcanceEnum.CORPO_A_CORPO,
    },
    [ItemEnum.ARMA_GRANDE]: {
        referencia: CORPO_A_CORPO, base: { quantidade: 2, faces: 8 }, tipo: FISICO,
        atributoDano: AtributoEnum.FORCA, alcance: AlcanceEnum.CORPO_A_CORPO,
    },
    [ItemEnum.ARMA_PESADA]: {
        referencia: CORPO_A_CORPO, base: { quantidade: 2, faces: 10 }, tipo: FISICO,
        atributoDano: AtributoEnum.FORCA, alcance: AlcanceEnum.CORPO_A_CORPO,
    },
    [ItemEnum.PISTOLA]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 6 }, tipo: BALISTICO,
        alcance: AlcanceEnum.CURTO, municao: ItemEnum.MUNICAO_9MM,
    },
    [ItemEnum.SUBMETRALHADORA]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 6 }, tipo: BALISTICO,
        alcance: AlcanceEnum.CURTO, municao: ItemEnum.MUNICAO_10MM,
    },
    [ItemEnum.ESCOPETA]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 2, faces: 4 }, tipo: BALISTICO,
        alcance: AlcanceEnum.CURTO, municao: ItemEnum.CARTUCHOS_12GA,
    },
    [ItemEnum.FUZIL_DE_ASSALTO]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 8 }, tipo: BALISTICO,
        alcance: AlcanceEnum.MEDIO, municao: ItemEnum.MUNICAO_5_56MM,
    },
    [ItemEnum.BALESTRA]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 8 },
        tipo: { tipo: TipoDanoEnum.FISICO, subtipo: SubtipoDanoEnum.PERFURACAO },
        alcance: AlcanceEnum.MEDIO, municao: ItemEnum.VIROTES,
    },
    [ItemEnum.RIFLE_DE_PRECISAO]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 10 }, tipo: BALISTICO,
        alcance: AlcanceEnum.LONGO, municao: ItemEnum.MUNICAO_7_62MM,
    },
    [ItemEnum.METRALHADORA]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 12 }, tipo: BALISTICO,
        alcance: AlcanceEnum.MEDIO, municao: ItemEnum.MUNICAO_12_7MM,
    },
    [ItemEnum.QUEBRA_ATOMOS]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 2, faces: 8 }, tipo: FOGO,
        alcance: AlcanceEnum.MEDIO, municao: ItemEnum.CELULAS_DE_PLASMA,
    },
    [ItemEnum.LANCA_CHAMAS]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 2, faces: 6 }, tipo: FOGO,
        alcance: AlcanceEnum.CURTO, municao: ItemEnum.TANQUE_DE_PROPANO,
        condicao: { condicao: CondicaoEnum.EM_CHAMAS },
    },
    // A referência é a Metralhadora; o alcance é o dela.
    [ItemEnum.TORRETA]: {
        referencia: ARMA_DE_FOGO, base: { quantidade: 1, faces: 12 }, tipo: BALISTICO,
        alcance: AlcanceEnum.MEDIO, municao: ItemEnum.MUNICAO_12_7MM,
    },
    [ItemEnum.MOTOSSERRA]: {
        referencia: CORPO_A_CORPO, base: { quantidade: 2, faces: 8 },
        tipo: { tipo: TipoDanoEnum.FISICO, subtipo: SubtipoDanoEnum.CORTE },
        atributoDano: AtributoEnum.FORCA, alcance: AlcanceEnum.CORPO_A_CORPO,
        municao: ItemEnum.GASOLINA, condicao: { condicao: CondicaoEnum.SANGRAMENTO },
    },
};

// Livro: "Explosivos", "Montar Explosivo" e "Exóticos" (Bazuca).
export const EXPLOSIVOS: Readonly<Partial<Record<ItemEnum, ExplosivoLoja>>> = {
    [ItemEnum.GRANADA_DE_MAO]: {
        base: { quantidade: 3, faces: 10 }, tipo: EXPLOSAO, alcance: AlcanceEnum.MEDIO, raio: 3,
        dtMontagem: 15,
    },
    [ItemEnum.GRANADA_DE_FRAGMENTACAO]: {
        base: { quantidade: 3, faces: 12 }, tipo: EXPLOSAO, alcance: AlcanceEnum.MEDIO, raio: 3,
        dtMontagem: 20,
    },
    [ItemEnum.GRANADA_DE_IMPACTO]: {
        base: { quantidade: 4, faces: 12 }, tipo: EXPLOSAO, alcance: AlcanceEnum.MEDIO, raio: 3,
        dadosReacaoAlvo: -2,
    },
    [ItemEnum.GRANADA_INCENDIARIA]: {
        base: { quantidade: 3, faces: 10 }, tipo: FOGO, alcance: AlcanceEnum.MEDIO, raio: 3,
        condicao: { condicao: CondicaoEnum.EM_CHAMAS }, dtMontagem: 25,
    },
    [ItemEnum.MOLOTOV]: {
        base: { quantidade: 3, faces: 8 }, tipo: FOGO, alcance: AlcanceEnum.CURTO, raio: 2,
        condicao: { condicao: CondicaoEnum.EM_CHAMAS }, turnosArea: 2, dtMontagem: 10,
    },
    [ItemEnum.GRANADA_DE_CONGELAMENTO]: {
        base: { quantidade: 3, faces: 8 },
        tipo: { tipo: TipoDanoEnum.QUIMICO, subtipo: SubtipoDanoEnum.FRIO },
        alcance: AlcanceEnum.MEDIO, raio: 3,
        condicao: { condicao: CondicaoEnum.IMOBILIZADO, turnos: 2 }, dtMontagem: 25,
    },
    [ItemEnum.GRANADA_DE_FUMACA]: {
        base: null, tipo: null, alcance: AlcanceEnum.MEDIO, raio: 5, turnosArea: 3, dtMontagem: 15,
    },
    [ItemEnum.MISSIL]: {
        base: { quantidade: 4, faces: 12 }, tipo: EXPLOSAO, alcance: null, raio: 7,
    },
};

// Livro: "Escudos".
export const ESCUDOS: Readonly<Partial<Record<ItemEnum, EscudoLoja>>> = {
    [ItemEnum.ESCUDO_LEVE]: {
        resistencia: 1, golpe: { quantidade: 1, faces: 3 }, base: { quantidade: 2, faces: 3 },
    },
    [ItemEnum.ESCUDO_MEDIO]: {
        resistencia: 2, golpe: { quantidade: 2, faces: 3 }, base: { quantidade: 2, faces: 4 },
    },
    [ItemEnum.ESCUDO_PESADO]: {
        resistencia: 3, golpe: { quantidade: 2, faces: 4 }, base: { quantidade: 2, faces: 6 },
    },
    [ItemEnum.ESCUDO_BARREIRA_MOVEL]: {
        resistencia: 5, golpe: { quantidade: 2, faces: 6 }, base: { quantidade: 2, faces: 8 },
    },
};

// Livro: "Proteções".
export const PROTECOES: Readonly<Partial<Record<
    ItemEnum, Readonly<Partial<Record<TipoDanoEnum, number>>>
>>> = {
    [ItemEnum.COLETE_LEVE]: { FISICO: 2 },
    [ItemEnum.COLETE_TATICO]: { FISICO: 3 },
    [ItemEnum.COLETE_DE_KEVLAR]: { FISICO: 3, BALISTICO: 3 },
    [ItemEnum.ROUPA_ANTI_QUIMICO]: { QUIMICO: 4 },
    [ItemEnum.ARMADURA_PESADA]: { FISICO: 6, BALISTICO: 6 },
};

// Cenas que cada munição dura. O Míssil é 1 disparo. Livro: "Munições".
export const CENAS_MUNICAO: Readonly<Partial<Record<ItemEnum, number>>> = {
    [ItemEnum.MUNICAO_9MM]: 3,
    [ItemEnum.MUNICAO_10MM]: 4,
    [ItemEnum.CARTUCHOS_12GA]: 2,
    [ItemEnum.MUNICAO_5_56MM]: 2,
    [ItemEnum.MUNICAO_7_62MM]: 2,
    [ItemEnum.MUNICAO_12_7MM]: 3,
    [ItemEnum.VIROTES]: 3,
    [ItemEnum.CELULAS_DE_PLASMA]: 2,
    [ItemEnum.TANQUE_DE_PROPANO]: 2,
    [ItemEnum.GASOLINA]: 2,
};

// Inventário que cada mochila soma. Livro: "Armazenamento".
export const INVENTARIO_MOCHILA: Readonly<Partial<Record<ItemEnum, number>>> = {
    [ItemEnum.MOCHILA_PEQUENA]: 3,
    [ItemEnum.MOCHILA_MEDIANA]: 6,
    [ItemEnum.MOCHILA_CARGUEIRA]: 12,
};
