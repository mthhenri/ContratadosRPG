import { AtributoEnum, CondicaoEnum, PenalidadeEnergiaEnum } from "../enums";

const { FORCA, LUTA, MEDICINA, PONTARIA, SENTIDOS } = AtributoEnum;

// O nome e o efeito de cada penalidade. Livro: "Energia Negativa".
export const PENALIDADES_ENERGIA: Readonly<Record<PenalidadeEnergiaEnum, {
    readonly nome: string; readonly efeito: string;
}>> = {
    [PenalidadeEnergiaEnum.CAIMBRA]: { nome: "Cãimbra", efeito: "−1 dado em Força e Luta." },
    [PenalidadeEnergiaEnum.FORA_DE_RITMO]: {
        nome: "Fora de Ritmo", efeito: "As habilidades custam +1 E.",
    },
    [PenalidadeEnergiaEnum.FRAGIL]: { nome: "Frágil", efeito: "Fica Frágil." },
    [PenalidadeEnergiaEnum.BRACOS_PESADOS]: {
        nome: "Braços Pesados", efeito: "−1 dado de dano nos ataques.",
    },
    [PenalidadeEnergiaEnum.GUARDA_BAIXA]: { nome: "Guarda Baixa", efeito: "Fica Exposto." },
    [PenalidadeEnergiaEnum.INSOLACAO]: {
        nome: "Insolação", efeito: "Perde a ação padrão do próximo turno.",
    },
    [PenalidadeEnergiaEnum.ENRIJECIDO]: {
        nome: "Enrijecido", efeito: "Fica Enrijecido: −2 m de deslocamento.",
    },
    [PenalidadeEnergiaEnum.MAOS_TREMENDO]: {
        nome: "Mãos Tremendo", efeito: "−1 dado em Luta, Pontaria e Medicina.",
    },
    [PenalidadeEnergiaEnum.OFEGANTE]: {
        nome: "Ofegante", efeito: "O limite de gasto cai 1, até o mínimo de 1.",
    },
    [PenalidadeEnergiaEnum.PRESSAO_BAIXA]: {
        nome: "Pressão Baixa", efeito: "Fica Inconsciente até o fim do próximo turno.",
    },
    [PenalidadeEnergiaEnum.VISAO_TURVA]: {
        nome: "Visão Turva", efeito: "−1 dado em Sentidos e Pontaria.",
    },
    [PenalidadeEnergiaEnum.ZONZO]: { nome: "Zonzo", efeito: "Fica Abalado." },
};

// Atributos em que a penalidade tira 1 dado.
export const DADO_PERDIDO: Readonly<
    Partial<Record<PenalidadeEnergiaEnum, readonly AtributoEnum[]>>
> = {
    [PenalidadeEnergiaEnum.CAIMBRA]: [FORCA, LUTA],
    [PenalidadeEnergiaEnum.MAOS_TREMENDO]: [LUTA, PONTARIA, MEDICINA],
    [PenalidadeEnergiaEnum.VISAO_TURVA]: [SENTIDOS, PONTARIA],
};

// Penalidades que são uma condição enquanto a faixa durar. A Pressão Baixa e a Insolação valem só
// por um turno: quem está jogando marca a condição ou a ação perdida.
export const CONDICAO_PENALIDADE: Readonly<Partial<Record<PenalidadeEnergiaEnum, CondicaoEnum>>> = {
    [PenalidadeEnergiaEnum.FRAGIL]: CondicaoEnum.FRAGIL,
    [PenalidadeEnergiaEnum.GUARDA_BAIXA]: CondicaoEnum.EXPOSTO,
    [PenalidadeEnergiaEnum.ENRIJECIDO]: CondicaoEnum.ENRIJECIDO,
    [PenalidadeEnergiaEnum.ZONZO]: CondicaoEnum.ABALADO,
};
