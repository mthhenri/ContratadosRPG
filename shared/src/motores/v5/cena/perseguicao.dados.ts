import { ManobraPerseguicaoEnum, RitmoPerseguicaoEnum } from "../enums";

// A quantas casas quem persegue precisa estar para alguém se esconder.
export const DISTANCIA_ESCONDER = 2;

// O que o Salto Bestial anda sem teste.
export const CASAS_DO_SALTO = 2;

// Quanto se anda em cada ritmo.
export interface Ritmo {
    readonly nome: string;

    // Dados a mais no teste.
    readonly dados: number;

    // As casas de quem passa e de quem falha.
    readonly sucesso: number;
    readonly falha: number;
}

// Livro: "Ritmo".
export const RITMOS: Readonly<Record<RitmoPerseguicaoEnum, Ritmo>> = {
    [RitmoPerseguicaoEnum.NORMAL]: { nome: "Normal", dados: 0, sucesso: 2, falha: 1 },
    [RitmoPerseguicaoEnum.DESESPERADO]: { nome: "Desesperado", dados: 1, sucesso: 3, falha: 0 },
};

// Livro: "Manobras de Perseguição".
export const MANOBRAS_PERSEGUICAO: Readonly<Record<ManobraPerseguicaoEnum, {
    readonly nome: string; readonly custo: number;
}>> = {
    [ManobraPerseguicaoEnum.SEGUNDO_FOLEGO]: { nome: "Segundo Fôlego", custo: 2 },
    [ManobraPerseguicaoEnum.ATALHO]: { nome: "Atalho", custo: 3 },
    [ManobraPerseguicaoEnum.EMPURRAO]: { nome: "Empurrão", custo: 2 },
};
