import { CategoriaItemEnum, ItemEnum, PorteEnum } from "../enums";

// Um item como a loja vende.
export interface ItemLoja {
    readonly nome: string;
    readonly categoria: CategoriaItemEnum;
    readonly custo: number;
    readonly peso: number;

    // Vazio quando o livro não informa.
    readonly porte: PorteEnum | null;
}

const {
    CORPO_A_CORPO, EXPLOSIVO, ARMA_DE_FOGO, MUNICAO, PROTECAO, ESCUDO, EXOTICO, ARMAZENAMENTO,
    OPERACIONAL, MEDICINAL,
} = CategoriaItemEnum;
const { UMA_MAO, DUAS_MAOS, UMA_OU_DUAS_MAOS, CORPO } = PorteEnum;

// Nome de cada categoria, como nos títulos do livro.
export const NOME_CATEGORIA_ITEM: Readonly<Record<CategoriaItemEnum, string>> = {
    [CORPO_A_CORPO]: "Corpo a Corpo",
    [EXPLOSIVO]: "Explosivos",
    [ARMA_DE_FOGO]: "Armas de Fogo",
    [MUNICAO]: "Munições",
    [PROTECAO]: "Proteções",
    [ESCUDO]: "Escudos",
    [EXOTICO]: "Exóticos",
    [ARMAZENAMENTO]: "Armazenamento",
    [OPERACIONAL]: "Itens Operacionais",
    [MEDICINAL]: "Itens Medicinais",
};

// Porte por extenso.
export const NOME_PORTE: Readonly<Record<PorteEnum, string>> = {
    [UMA_MAO]: "Uma mão",
    [DUAS_MAOS]: "Duas mãos",
    [UMA_OU_DUAS_MAOS]: "Uma ou duas mãos",
    [CORPO]: "Corpo",
};

// Loja da Fundação: nome, categoria, preço, peso e porte.
//
// Livro: tabelas de "Equipamento".
export const ITENS: Readonly<Record<ItemEnum, ItemLoja>> = {
    [ItemEnum.ACESSORIO_DE_COMBATE]: {
        nome: "Acessório de Combate", categoria: CORPO_A_CORPO, custo: 250, peso: 0.5,
        porte: UMA_OU_DUAS_MAOS,
    },
    [ItemEnum.ARMA_LEVE]: {
        nome: "Leve", categoria: CORPO_A_CORPO, custo: 500, peso: 1, porte: UMA_MAO,
    },
    [ItemEnum.ARMA_MEDIANA]: {
        nome: "Mediana", categoria: CORPO_A_CORPO, custo: 1000, peso: 2, porte: UMA_MAO,
    },
    [ItemEnum.ARMA_GRANDE]: {
        nome: "Grande", categoria: CORPO_A_CORPO, custo: 1250, peso: 3, porte: DUAS_MAOS,
    },
    [ItemEnum.ARMA_PESADA]: {
        nome: "Pesada", categoria: CORPO_A_CORPO, custo: 1500, peso: 5, porte: DUAS_MAOS,
    },
    [ItemEnum.GRANADA_DE_MAO]: {
        nome: "Granada de Mão", categoria: EXPLOSIVO, custo: 350, peso: 1, porte: null,
    },
    [ItemEnum.GRANADA_DE_FRAGMENTACAO]: {
        nome: "Granada de Fragmentação", categoria: EXPLOSIVO, custo: 500, peso: 1, porte: null,
    },
    [ItemEnum.GRANADA_DE_IMPACTO]: {
        nome: "Granada de Impacto", categoria: EXPLOSIVO, custo: 750, peso: 1, porte: null,
    },
    [ItemEnum.GRANADA_INCENDIARIA]: {
        nome: "Granada Incendiária", categoria: EXPLOSIVO, custo: 600, peso: 1, porte: null,
    },
    [ItemEnum.MOLOTOV]: {
        nome: "Molotov", categoria: EXPLOSIVO, custo: 400, peso: 1, porte: null,
    },
    [ItemEnum.GRANADA_DE_CONGELAMENTO]: {
        nome: "Granada de Congelamento", categoria: EXPLOSIVO, custo: 600, peso: 1, porte: null,
    },
    [ItemEnum.GRANADA_DE_FUMACA]: {
        nome: "Granada de Fumaça", categoria: EXPLOSIVO, custo: 300, peso: 1, porte: null,
    },
    [ItemEnum.SUCATA_DE_EXPLOSIVOS]: {
        nome: "Sucata de Explosivos", categoria: EXPLOSIVO, custo: 150, peso: 1, porte: null,
    },
    [ItemEnum.PISTOLA]: {
        nome: "Pistola", categoria: ARMA_DE_FOGO, custo: 500, peso: 1, porte: UMA_MAO,
    },
    [ItemEnum.SUBMETRALHADORA]: {
        nome: "Submetralhadora", categoria: ARMA_DE_FOGO, custo: 600, peso: 1, porte: UMA_MAO,
    },
    [ItemEnum.ESCOPETA]: {
        nome: "Escopeta", categoria: ARMA_DE_FOGO, custo: 750, peso: 2, porte: DUAS_MAOS,
    },
    [ItemEnum.FUZIL_DE_ASSALTO]: {
        nome: "Fuzil de Assalto", categoria: ARMA_DE_FOGO, custo: 1000, peso: 2, porte: DUAS_MAOS,
    },
    [ItemEnum.BALESTRA]: {
        nome: "Balestra", categoria: ARMA_DE_FOGO, custo: 750, peso: 1.5, porte: DUAS_MAOS,
    },
    [ItemEnum.RIFLE_DE_PRECISAO]: {
        nome: "Rifle de Precisão", categoria: ARMA_DE_FOGO, custo: 1250, peso: 2, porte: DUAS_MAOS,
    },
    [ItemEnum.METRALHADORA]: {
        nome: "Metralhadora", categoria: ARMA_DE_FOGO, custo: 2000, peso: 4, porte: DUAS_MAOS,
    },
    [ItemEnum.MUNICAO_9MM]: {
        nome: "9mm", categoria: MUNICAO, custo: 100, peso: 0.5, porte: null,
    },
    [ItemEnum.MUNICAO_10MM]: {
        nome: "10mm", categoria: MUNICAO, custo: 180, peso: 0.7, porte: null,
    },
    [ItemEnum.CARTUCHOS_12GA]: {
        nome: "Cartuchos 12GA", categoria: MUNICAO, custo: 100, peso: 0.5, porte: null,
    },
    [ItemEnum.MUNICAO_5_56MM]: {
        nome: "5.56mm", categoria: MUNICAO, custo: 200, peso: 1, porte: null,
    },
    [ItemEnum.MUNICAO_7_62MM]: {
        nome: "7.62mm", categoria: MUNICAO, custo: 300, peso: 1, porte: null,
    },
    [ItemEnum.MUNICAO_12_7MM]: {
        nome: "12.7mm", categoria: MUNICAO, custo: 450, peso: 1.5, porte: null,
    },
    [ItemEnum.VIROTES]: {
        nome: "Virotes", categoria: MUNICAO, custo: 130, peso: 1, porte: null,
    },
    [ItemEnum.CELULAS_DE_PLASMA]: {
        nome: "Células de Plasma", categoria: MUNICAO, custo: 400, peso: 1.5, porte: null,
    },
    [ItemEnum.TANQUE_DE_PROPANO]: {
        nome: "Tanque de Propano", categoria: MUNICAO, custo: 500, peso: 1, porte: null,
    },
    [ItemEnum.GASOLINA]: {
        nome: "Gasolina", categoria: MUNICAO, custo: 300, peso: 2, porte: null,
    },
    [ItemEnum.MISSIL]: {
        nome: "Míssil", categoria: EXPLOSIVO, custo: 1000, peso: 3, porte: null,
    },
    [ItemEnum.COLETE_LEVE]: {
        nome: "Colete Leve", categoria: PROTECAO, custo: 500, peso: 0.5, porte: CORPO,
    },
    [ItemEnum.COLETE_TATICO]: {
        nome: "Colete Tático", categoria: PROTECAO, custo: 1000, peso: 1, porte: CORPO,
    },
    [ItemEnum.COLETE_DE_KEVLAR]: {
        nome: "Colete de Kevlar", categoria: PROTECAO, custo: 1500, peso: 2, porte: CORPO,
    },
    [ItemEnum.ROUPA_ANTI_QUIMICO]: {
        nome: "Roupa Anti-Químico", categoria: PROTECAO, custo: 2500, peso: 2, porte: CORPO,
    },
    [ItemEnum.ARMADURA_PESADA]: {
        nome: "Armadura Pesada", categoria: PROTECAO, custo: 3000, peso: 4, porte: CORPO,
    },
    [ItemEnum.ESCUDO_LEVE]: {
        nome: "Escudo Leve", categoria: ESCUDO, custo: 300, peso: 1, porte: UMA_MAO,
    },
    [ItemEnum.ESCUDO_MEDIO]: {
        nome: "Escudo Médio", categoria: ESCUDO, custo: 750, peso: 2, porte: UMA_MAO,
    },
    [ItemEnum.ESCUDO_PESADO]: {
        nome: "Escudo Pesado", categoria: ESCUDO, custo: 1250, peso: 3, porte: DUAS_MAOS,
    },
    [ItemEnum.ESCUDO_BARREIRA_MOVEL]: {
        nome: "Escudo-Barreira Móvel", categoria: ESCUDO, custo: 1750, peso: 4, porte: DUAS_MAOS,
    },
    [ItemEnum.QUEBRA_ATOMOS]: {
        nome: "Quebra-Átomos", categoria: EXOTICO, custo: 3500, peso: 4, porte: null,
    },
    [ItemEnum.LANCA_CHAMAS]: {
        nome: "Lança-Chamas", categoria: EXOTICO, custo: 3000, peso: 4, porte: null,
    },
    [ItemEnum.TORRETA]: {
        nome: "Torreta", categoria: EXOTICO, custo: 7500, peso: 5, porte: null,
    },
    [ItemEnum.MOTOSSERRA]: {
        nome: "Motosserra", categoria: EXOTICO, custo: 2500, peso: 3, porte: null,
    },
    [ItemEnum.BAZUCA]: {
        nome: "Bazuca", categoria: EXOTICO, custo: 3000, peso: 7, porte: null,
    },
    [ItemEnum.POCHETE]: {
        nome: "Pochete", categoria: ARMAZENAMENTO, custo: 300, peso: 0.2, porte: CORPO,
    },
    [ItemEnum.MOCHILA_PEQUENA]: {
        nome: "Mochila Pequena", categoria: ARMAZENAMENTO, custo: 300, peso: 0.3, porte: CORPO,
    },
    [ItemEnum.MOCHILA_MEDIANA]: {
        nome: "Mochila Mediana", categoria: ARMAZENAMENTO, custo: 750, peso: 0.5, porte: CORPO,
    },
    [ItemEnum.MOCHILA_CARGUEIRA]: {
        nome: "Mochila Cargueira", categoria: ARMAZENAMENTO, custo: 2000, peso: 1, porte: CORPO,
    },
    [ItemEnum.REFEICAO]: {
        nome: "Refeição", categoria: OPERACIONAL, custo: 50, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.RACAO_ENERGETICA]: {
        nome: "Ração Energética", categoria: OPERACIONAL, custo: 50, peso: 0.3, porte: UMA_MAO,
    },
    [ItemEnum.REFEICAO_PROTEICA]: {
        nome: "Refeição Proteica", categoria: OPERACIONAL, custo: 50, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.REFEICAO_COMPLETA]: {
        nome: "Refeição Completa", categoria: OPERACIONAL, custo: 200, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.ENERGETICO_SIMPLES]: {
        nome: "Energético Simples", categoria: OPERACIONAL, custo: 50, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.ENERGETICO_REFORCADO]: {
        nome: "Energético Reforçado", categoria: OPERACIONAL, custo: 125, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.ENERGETICO_CONCENTRADO]: {
        nome: "Energético Concentrado", categoria: OPERACIONAL, custo: 200, peso: 0.5,
        porte: UMA_MAO,
    },
    [ItemEnum.PILULA_DE_ADRENALINA]: {
        nome: "Pílula de Adrenalina", categoria: OPERACIONAL, custo: 150, peso: 0.1, porte: UMA_MAO,
    },
    [ItemEnum.ADESIVO_DE_LIBERACAO_LENTA]: {
        nome: "Adesivo de Liberação Lenta", categoria: OPERACIONAL, custo: 250, peso: 0.1,
        porte: UMA_MAO,
    },
    [ItemEnum.CARGA_VITAL]: {
        nome: "Carga Vital", categoria: OPERACIONAL, custo: 450, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.CONFORTO_PESSOAL]: {
        nome: "Conforto Pessoal", categoria: OPERACIONAL, custo: 20, peso: 0.1, porte: UMA_MAO,
    },
    [ItemEnum.TANQUE_DE_OXIGENIO]: {
        nome: "Tanque de Oxigênio", categoria: OPERACIONAL, custo: 300, peso: 1, porte: null,
    },
    [ItemEnum.SINALIZADOR]: {
        nome: "Sinalizador", categoria: OPERACIONAL, custo: 100, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.ALGEMAS]: {
        nome: "Algemas", categoria: OPERACIONAL, custo: 200, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.CONTINGENCIA_VIVA]: {
        nome: "Contingência Viva", categoria: OPERACIONAL, custo: 1500, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.CORDA_COM_GANCHO]: {
        nome: "Corda com Gancho", categoria: OPERACIONAL, custo: 100, peso: 1.5, porte: DUAS_MAOS,
    },
    [ItemEnum.DISPOSITIVO_DE_DISTRACAO]: {
        nome: "Dispositivo de Distração", categoria: OPERACIONAL, custo: 300, peso: 0.5,
        porte: UMA_MAO,
    },
    [ItemEnum.EQUIPAMENTO_DE_DESCANSO]: {
        nome: "Equipamento de Descanso", categoria: OPERACIONAL, custo: 400, peso: 2.5,
        porte: DUAS_MAOS,
    },
    [ItemEnum.KIT_DE_REPARO]: {
        nome: "Kit de Reparo", categoria: OPERACIONAL, custo: 350, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.LOCKPICK]: {
        nome: "Lockpick", categoria: OPERACIONAL, custo: 50, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.SENSOR_DE_MOVIMENTO]: {
        nome: "Sensor de Movimento", categoria: OPERACIONAL, custo: 250, peso: 0.3, porte: UMA_MAO,
    },
    [ItemEnum.TRAVA_DE_PORTA]: {
        nome: "Trava de Porta", categoria: OPERACIONAL, custo: 150, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.BANDOLEIRA]: {
        nome: "Bandoleira", categoria: OPERACIONAL, custo: 250, peso: 1, porte: CORPO,
    },
    [ItemEnum.BINOCULOS]: {
        nome: "Binóculos", categoria: OPERACIONAL, custo: 250, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.KIT_DE_TRANSMISSAO_DE_RADIO]: {
        nome: "Kit de Transmissão de Rádio", categoria: OPERACIONAL, custo: 2500, peso: 4,
        porte: DUAS_MAOS,
    },
    [ItemEnum.LANTERNA]: {
        nome: "Lanterna", categoria: OPERACIONAL, custo: 50, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.LANTERNA_TATICA]: {
        nome: "Lanterna Tática", categoria: OPERACIONAL, custo: 200, peso: 0.3, porte: CORPO,
    },
    [ItemEnum.MASCARA_DE_RESPIRACAO]: {
        nome: "Máscara de Respiração", categoria: OPERACIONAL, custo: 1000, peso: 1, porte: CORPO,
    },
    [ItemEnum.MEDIDOR_DE_CAMPO]: {
        nome: "Medidor de Campo", categoria: OPERACIONAL, custo: 800, peso: 1, porte: UMA_MAO,
    },
    [ItemEnum.OCULOS_DE_VISAO_NOTURNA]: {
        nome: "Óculos de Visão Noturna", categoria: OPERACIONAL, custo: 1250, peso: 1, porte: CORPO,
    },
    [ItemEnum.OCULOS_DE_VISAO_TERMICA]: {
        nome: "Óculos de Visão Térmica", categoria: OPERACIONAL, custo: 1000, peso: 1, porte: CORPO,
    },
    [ItemEnum.PONTO_DE_COMUNICACAO]: {
        nome: "Ponto de Comunicação", categoria: OPERACIONAL, custo: 250, peso: 0.2, porte: CORPO,
    },
    [ItemEnum.RADIO_COMUNICADOR]: {
        nome: "Rádio Comunicador", categoria: OPERACIONAL, custo: 100, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.ANCORA_MNEMONICA]: {
        nome: "Âncora Mnemônica", categoria: OPERACIONAL, custo: 500, peso: 0.2, porte: UMA_MAO,
    },
    [ItemEnum.FONES_DE_RUIDO_BRANCO]: {
        nome: "Fones de Ruído Branco", categoria: OPERACIONAL, custo: 300, peso: 0.2, porte: CORPO,
    },
    [ItemEnum.ESTOJO_DE_CONTENCAO]: {
        nome: "Estojo de Contenção", categoria: OPERACIONAL, custo: 400, peso: 1, porte: null,
    },
    [ItemEnum.BANDAGEM]: {
        nome: "Bandagem", categoria: MEDICINAL, custo: 50, peso: 0.2, porte: UMA_MAO,
    },
    [ItemEnum.SPRAY_MEDICINAL]: {
        nome: "Spray Medicinal", categoria: MEDICINAL, custo: 150, peso: 0.3, porte: UMA_MAO,
    },
    [ItemEnum.GEL_CICATRIZANTE]: {
        nome: "Gel Cicatrizante", categoria: MEDICINAL, custo: 250, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.POMADA_MEDICA]: {
        nome: "Pomada Médica", categoria: MEDICINAL, custo: 500, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.KIT_MEDICO]: {
        nome: "Kit Médico", categoria: MEDICINAL, custo: 1000, peso: 2, porte: DUAS_MAOS,
    },
    [ItemEnum.REANIMADOR]: {
        nome: "Reanimador", categoria: MEDICINAL, custo: 1750, peso: 3, porte: DUAS_MAOS,
    },
    [ItemEnum.MALHA_REGENERATIVA]: {
        nome: "Malha Regenerativa", categoria: MEDICINAL, custo: 2500, peso: 3, porte: UMA_MAO,
    },
    [ItemEnum.UNIDADE_MEDICA_PORTATIL]: {
        nome: "Unidade Médica Portátil", categoria: MEDICINAL, custo: 4000, peso: 4,
        porte: DUAS_MAOS,
    },
    [ItemEnum.ADRENALINA]: {
        nome: "Adrenalina", categoria: MEDICINAL, custo: 1000, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.AMPOLA_DE_ESTIMULO_NEUROLOGICO]: {
        nome: "Ampola de Estímulo Neurológico", categoria: MEDICINAL, custo: 1150, peso: 1,
        porte: DUAS_MAOS,
    },
    [ItemEnum.ANALGESICO]: {
        nome: "Analgésico", categoria: MEDICINAL, custo: 1500, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.ANESTESIA]: {
        nome: "Anestesia", categoria: MEDICINAL, custo: 1250, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.CALMANTE]: {
        nome: "Calmante", categoria: MEDICINAL, custo: 300, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.COMPRESSOR_DE_FERIDA]: {
        nome: "Compressor de Ferida", categoria: MEDICINAL, custo: 500, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.DESFIBRILADOR]: {
        nome: "Desfibrilador", categoria: MEDICINAL, custo: 1500, peso: 1, porte: DUAS_MAOS,
    },
    [ItemEnum.ESTABILIZADOR_DE_LESAO]: {
        nome: "Estabilizador de Lesão", categoria: MEDICINAL, custo: 2000, peso: 1,
        porte: DUAS_MAOS,
    },
    [ItemEnum.ESTERILIZANTE_MEDICINAL]: {
        nome: "Esterilizante Medicinal", categoria: MEDICINAL, custo: 1250, peso: 1,
        porte: DUAS_MAOS,
    },
    [ItemEnum.ESTIMULANTE_POTENTE]: {
        nome: "Estimulante Potente", categoria: MEDICINAL, custo: 1750, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.INALADOR_MEDICINAL]: {
        nome: "Inalador Medicinal", categoria: MEDICINAL, custo: 100, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.KIT_DE_TRATAMENTO]: {
        nome: "Kit de Tratamento", categoria: MEDICINAL, custo: 500, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.MORFINA]: {
        nome: "Morfina", categoria: MEDICINAL, custo: 1000, peso: 0.5, porte: DUAS_MAOS,
    },
    [ItemEnum.SUPRESSOR_COGNITIVO]: {
        nome: "Supressor Cognitivo", categoria: MEDICINAL, custo: 1000, peso: 0.5, porte: UMA_MAO,
    },
    [ItemEnum.SOLUCAO_ENERGIZANTE]: {
        nome: "Solução Energizante", categoria: MEDICINAL, custo: 1000, peso: 0.5, porte: UMA_MAO,
    },
};
