import type { FormulaDto as Formula } from "../comum";
import { ItemEnum } from "../enums";

// Um item tomado, que age por alguns turnos.
export interface ItemTomado {
    // Turnos que ele dura: rolados ou, sem dados, fixos.
    readonly duracao: Formula;

    // Turnos de Cansado quando ele acaba.
    readonly cansado: number;

    // Conta no fim do turno do agente, e não no começo.
    readonly noFimDoTurno?: boolean;
}

/** Um item que dura 1 dado de turnos, mais um valor fixo. */
function criarTomado(faces: number, fixo = 0, cansado = 0): ItemTomado {
    return { duracao: { dados: [{ quantidade: 1, faces }], fixo }, cansado };
}

// Os itens cujo efeito dura turnos, com o que cobram no fim. O fim da Carga Vital tem conta
// própria, em `itens-tomados.ts`.
//
// Livro: "Outros Itens Medicinais" e "Consumíveis".
export const ITENS_TOMADOS: Readonly<Partial<Record<ItemEnum, ItemTomado>>> = {
    [ItemEnum.ADRENALINA]: criarTomado(6, 0, 1),
    [ItemEnum.ANALGESICO]: criarTomado(6, 1),
    [ItemEnum.ANESTESIA]: criarTomado(4, 1),
    [ItemEnum.ESTIMULANTE_POTENTE]: criarTomado(8, 0, 2),
    [ItemEnum.MORFINA]: criarTomado(4),
    [ItemEnum.SOLUCAO_ENERGIZANTE]: criarTomado(8),
    [ItemEnum.SUPRESSOR_COGNITIVO]: criarTomado(8),
    [ItemEnum.CARGA_VITAL]: criarTomado(4, 1),
    [ItemEnum.ADESIVO_DE_LIBERACAO_LENTA]: { duracao: { dados: [], fixo: 4 }, cansado: 0 },

    // Não tem efeito enquanto dura: é a espera até o Cansado do fim do próximo turno.
    [ItemEnum.PILULA_DE_ADRENALINA]: {
        duracao: { dados: [], fixo: 1 }, cansado: 2, noFimDoTurno: true,
    },
};

// A DT de Medicina para usar um item que não é de cura. Quem não está aqui não pede teste.
export const DT_MEDICINA: Readonly<Partial<Record<ItemEnum, number>>> = {
    [ItemEnum.ADRENALINA]: 10,
    [ItemEnum.ANALGESICO]: 10,
    [ItemEnum.ANESTESIA]: 10,
    [ItemEnum.COMPRESSOR_DE_FERIDA]: 15,
    [ItemEnum.DESFIBRILADOR]: 10,
    [ItemEnum.ESTABILIZADOR_DE_LESAO]: 15,
    [ItemEnum.ESTERILIZANTE_MEDICINAL]: 10,
    [ItemEnum.ESTIMULANTE_POTENTE]: 10,
    [ItemEnum.KIT_DE_TRATAMENTO]: 15,
    [ItemEnum.MORFINA]: 10,
    [ItemEnum.SUPRESSOR_COGNITIVO]: 10,
    [ItemEnum.SOLUCAO_ENERGIZANTE]: 10,
};
