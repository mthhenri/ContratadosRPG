import { SituacaoNovoAgenteEnum } from "../enums";

// O que um novo agente recebe. Livro: "Dinheiro e Equipamento Inicial" e "Bônus Monetário".
export const DINHEIRO_BASE = 1000;
export const DINHEIRO_POR_PONTO = 250;
export const DADOS_DINHEIRO_INICIAL = { quantidade: 4, faces: 4 } as const;
export const BONUS_POR_PRESTIGIO = 500;

// Um Experimento começa com isto quando a média do esquadrão é 0 ou negativa.
export const PRESTIGIO_EXPERIMENTO_SEM_MEDIA = -1;

// A cada quantos pontos da média o novo agente perde 1 de Prestígio. Livro: "Prestígio Inicial".
export const REDUCAO_PRESTIGIO: Readonly<Record<SituacaoNovoAgenteEnum, {
    readonly convencional: number;
    readonly experimento: number;
}>> = {
    [SituacaoNovoAgenteEnum.MORTE_OU_INICIO]: { convencional: 7, experimento: 5 },
    [SituacaoNovoAgenteEnum.APOSENTADORIA]: { convencional: 10, experimento: 5 },
    [SituacaoNovoAgenteEnum.CONTENCAO]: { convencional: 5, experimento: 3 },
};

// O que a habilidade de um item de herança pode ser em cada degrau.
export interface DegrauHeranca {
    readonly degrau: number;
    readonly nivelMinimo: number;
    readonly custoMaximo: number;
}

// Livro: "Herança".
export const DEGRAUS_HERANCA: readonly DegrauHeranca[] = [
    { degrau: 1, nivelMinimo: 0, custoMaximo: 2 },
    { degrau: 2, nivelMinimo: 7, custoMaximo: 4 },
    { degrau: 3, nivelMinimo: 14, custoMaximo: 6 },
];
