import { ManobraFurtivaEnum, ModoFurtivoEnum, TipoAcaoEnum } from "../enums";

export const FURTIVIDADE_MAXIMA = 100;

// O menor valor com que se entra na cena por um esconderijo da Perseguição.
export const MINIMO_ESCONDERIJO = 50;

// A ameaça rola mais 1D100 a cada tanto de Ruído.
export const RUIDO_POR_DADO = 3;

// Até quanto se passa ao aliado em Puxar para a Sombra.
export const PASSAGEM_MAXIMA = 10;

// Com Passos Furtivos, falhar por até isto não faz Ruído.
export const FALHA_SEM_RUIDO = 5;

// Quantas vezes cada agente pode Observar na cena.
export const OBSERVAR_POR_CENA = 2;

// Os dados que cada modo soma ao teste. Livro: "Agir em Silêncio".
export const DADOS_DO_MODO: Readonly<Record<ModoFurtivoEnum, number>> = {
    [ModoFurtivoEnum.CAUTELOSO]: -1,
    [ModoFurtivoEnum.NORMAL]: 0,
    [ModoFurtivoEnum.DESCUIDADO]: 1,
};

// Uma manobra da Cena Furtiva.
export interface ManobraFurtiva {
    readonly nome: string;
    readonly custo: number;

    // `null` na Sombra Extra, que usa a ação do próprio Esconder-se.
    readonly acao: TipoAcaoEnum | null;

    // Ruído que ela tira da rodada.
    readonly tiraRuido?: number;
}

// Livro: "Manobras de Furtividade".
export const MANOBRAS_FURTIVAS: Readonly<Record<ManobraFurtivaEnum, ManobraFurtiva>> = {
    [ManobraFurtivaEnum.SOMBRA_EXTRA]: { nome: "Sombra Extra", custo: 2, acao: null },
    [ManobraFurtivaEnum.PRENDER_O_FOLEGO]: {
        nome: "Prender o Fôlego", custo: 3, acao: TipoAcaoEnum.REACAO,
    },
    [ManobraFurtivaEnum.PUXAR_PARA_A_SOMBRA]: {
        nome: "Puxar para a Sombra", custo: 3, acao: TipoAcaoEnum.PADRAO,
    },
    [ManobraFurtivaEnum.OBSERVAR]: { nome: "Observar", custo: 2, acao: TipoAcaoEnum.MOVIMENTO },
    [ManobraFurtivaEnum.DISTRAIR]: {
        nome: "Distrair", custo: 2, acao: TipoAcaoEnum.PADRAO, tiraRuido: 2,
    },
    [ManobraFurtivaEnum.ISCA]: {
        nome: "Isca", custo: 0, acao: TipoAcaoEnum.PADRAO, tiraRuido: 3,
    },
};
