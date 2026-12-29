import {
    MagnitudeMorteEnum, ModificadorMorteEnum, NivelAmeacaEnum, PesoCenaEnum,
} from "../enums";

// O peso de uma cena. A DT é fixa e não soma Nível.
export interface PesoCena {
    readonly nome: string;
    readonly dt: number;

    // Corte no limite de gasto diante do gatilho, em número positivo.
    readonly corte: number;
}

// Livro: "Teste de Medo".
export const PESOS_CENA: Readonly<Record<PesoCenaEnum, PesoCena>> = {
    [PesoCenaEnum.INQUIETANTE]: { nome: "Inquietante", dt: 15, corte: 0 },
    [PesoCenaEnum.PERTURBADORA]: { nome: "Perturbadora", dt: 20, corte: 0 },
    [PesoCenaEnum.TRAUMATICA]: { nome: "Traumática", dt: 25, corte: 1 },
    [PesoCenaEnum.DEVASTADORA]: { nome: "Devastadora", dt: 30, corte: 2 },
    [PesoCenaEnum.AVASSALADORA]: { nome: "Avassaladora", dt: 35, corte: 4 },
    [PesoCenaEnum.INCONCEBIVEL]: { nome: "Inconcebível", dt: 40, corte: 6 },
};

// Peso padrão de ver uma criatura pela primeira vez. A Nula não pede teste. O Mestre pode mudar um
// degrau.
export const PESO_POR_AMEACA: Readonly<Record<NivelAmeacaEnum, PesoCenaEnum | null>> = {
    [NivelAmeacaEnum.NULA]: null,
    [NivelAmeacaEnum.BAIXA]: PesoCenaEnum.INQUIETANTE,
    [NivelAmeacaEnum.MEDIA]: PesoCenaEnum.PERTURBADORA,
    [NivelAmeacaEnum.ALTA]: PesoCenaEnum.TRAUMATICA,
    [NivelAmeacaEnum.EXTREMA]: PesoCenaEnum.DEVASTADORA,
    [NivelAmeacaEnum.CATASTROFICA]: PesoCenaEnum.AVASSALADORA,
    [NivelAmeacaEnum.APOCALIPTICA]: PesoCenaEnum.INCONCEBIVEL,
};

// Livro: "Lidando com a Morte".
export const DT_MAGNITUDE_MORTE: Readonly<Record<MagnitudeMorteEnum, number>> = {
    [MagnitudeMorteEnum.IRRELEVANTE]: 15,
    [MagnitudeMorteEnum.PERIFERICA]: 20,
    [MagnitudeMorteEnum.OPERACIONAL]: 25,
    [MagnitudeMorteEnum.PESSOAL]: 30,
    [MagnitudeMorteEnum.IMPORTANTE]: 35,
};

export const DT_MODIFICADOR_MORTE: Readonly<Record<ModificadorMorteEnum, number>> = {
    [ModificadorMorteEnum.BRUTAL]: 5,
    [ModificadorMorteEnum.ABANDONO]: 10,
    [ModificadorMorteEnum.CULPADO]: 15,
    [ModificadorMorteEnum.SACRIFICIO_HEROICO]: -5,
    [ModificadorMorteEnum.METAMORFOSE]: 10,
};

export const DT_MAXIMA_MORTE = 40;

// Em dinheiro, na Base. Livro: "Trauma".
export const CUSTO_TRATAMENTO_TRAUMA = 300;
