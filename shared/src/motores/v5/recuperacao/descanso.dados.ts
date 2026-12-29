import { DescansoEnum, ItemEnum, LocalDescansoEnum } from "../enums";

// Quantas vezes a unidade de cada barra se recupera.
export interface Multiplicadores {
    readonly energia: number;
    readonly vida: number;
}

// Quanto um Energético recupera e por quantos turnos.
export interface Energetico {
    readonly multiplicador: number;
    readonly turnos: number;
}

export const ENERGETICOS_POR_DIA = 3;

// Livro: "Descanso".
export const DESCANSOS: Readonly<Record<DescansoEnum, Multiplicadores>> = {
    [DescansoEnum.CURTO]: { energia: 2, vida: 0 },
    [DescansoEnum.MEDIO]: { energia: 4, vida: 1 },
    [DescansoEnum.LONGO]: { energia: 8, vida: 3 },
};

// Já inclui o ambiente Confortável. Livro: "Descanso na Base".
export const DESCANSO_NA_BASE: Readonly<Record<LocalDescansoEnum, Multiplicadores>> = {
    [LocalDescansoEnum.ALOJAMENTO]: { energia: 2, vida: 1 },
    [LocalDescansoEnum.ENFERMARIA]: { energia: 1, vida: 2 },
};

// Livro: "Consumíveis".
export const REFEICOES: Readonly<Partial<Record<ItemEnum, Multiplicadores>>> = {
    [ItemEnum.REFEICAO]: { energia: 1, vida: 1 },
    [ItemEnum.RACAO_ENERGETICA]: { energia: 2, vida: 0 },
    [ItemEnum.REFEICAO_PROTEICA]: { energia: 0, vida: 2 },
    [ItemEnum.REFEICAO_COMPLETA]: { energia: 2, vida: 2 },
};

// Livro: "Consumíveis".
export const ENERGETICOS: Readonly<Partial<Record<ItemEnum, Energetico>>> = {
    [ItemEnum.ENERGETICO_SIMPLES]: { multiplicador: 1, turnos: 1 },
    [ItemEnum.ENERGETICO_REFORCADO]: { multiplicador: 2, turnos: 1 },
    [ItemEnum.ENERGETICO_CONCENTRADO]: { multiplicador: 3, turnos: 1 },
    [ItemEnum.PILULA_DE_ADRENALINA]: { multiplicador: 2, turnos: 1 },
    [ItemEnum.ADESIVO_DE_LIBERACAO_LENTA]: { multiplicador: 1, turnos: 4 },
};
