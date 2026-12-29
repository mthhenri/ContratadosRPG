import { MelhoriaNivelEnum } from "../enums";

// De onde a habilidade é, do ponto de vista de um agente: da classe ou do arquétipo dele, geral, ou
// de outra classe ou outro arquétipo.
export type CamadaHabilidade = "PROPRIA" | "GERAL" | "OUTRA";

// Quantas habilidades de cada camada fecham uma melhoria.
export type Composicao = Readonly<Record<CamadaHabilidade, number>>;

export const CAMADAS: readonly CamadaHabilidade[] = ["PROPRIA", "GERAL", "OUTRA"];

// O que cada melhoria pode virar. A primeira opção é a do livro, e as outras são as trocas: uma de
// classe vale duas gerais, e a Fortificação vale uma de classe ou duas gerais.
//
// Livro: "Níveis e Melhorias de Agente".
export const COMPOSICOES: Readonly<Record<MelhoriaNivelEnum, readonly Composicao[]>> = {
    [MelhoriaNivelEnum.INICIAL]: [
        { PROPRIA: 2, GERAL: 0, OUTRA: 0 },
        { PROPRIA: 0, GERAL: 4, OUTRA: 0 },
        { PROPRIA: 1, GERAL: 2, OUTRA: 0 },
    ],
    [MelhoriaNivelEnum.CLASSE_OU_ARQUETIPO]: [
        { PROPRIA: 1, GERAL: 0, OUTRA: 0 },
        { PROPRIA: 0, GERAL: 2, OUTRA: 0 },
    ],
    [MelhoriaNivelEnum.GERAL]: [
        { PROPRIA: 0, GERAL: 1, OUTRA: 0 },
    ],
    [MelhoriaNivelEnum.OUTRA_CLASSE_OU_ARQUETIPO]: [
        { PROPRIA: 0, GERAL: 0, OUTRA: 1 },
    ],
    [MelhoriaNivelEnum.FORTIFICACAO]: [
        { PROPRIA: 0, GERAL: 0, OUTRA: 0 },
        { PROPRIA: 1, GERAL: 0, OUTRA: 0 },
        { PROPRIA: 0, GERAL: 2, OUTRA: 0 },
    ],
};
