import type { DadoDto as Dado } from "../comum";
import { ModuloFragmentoEnum, MoldeDomEnum, NivelAmeacaEnum, PatenteEnum } from "../enums";

// Os dados de um molde num Módulo, sem e com a Fome cumprida.
export interface DadosDom {
    readonly adormecido: readonly Dado[];
    readonly desperto: readonly Dado[];
}

export type DuracaoFenomeno = "1_TURNO" | "1_MINUTO" | "CENA";

// O que o LDA paga e cobra por um Módulo, em D$, e a patente que pode comprá-lo.
export interface MercadoFragmento {
    readonly venda: number;
    readonly compra: number;
    readonly patenteMinima: PatenteEnum;
}

// Do mais fraco ao excepcional. A posição é a linha das tabelas de Dom.
export const MODULOS: readonly ModuloFragmentoEnum[] = Object.values(ModuloFragmentoEnum);
export const LINHA_III = MODULOS.indexOf(ModuloFragmentoEnum.III);
export const LINHA_I = MODULOS.indexOf(ModuloFragmentoEnum.I);

// O Nível em que uma criatura pode deixar o Módulo Zero, e um agente, virar uma.
export const NIVEL_MODULO_ZERO = 18;

export const NOME_MOLDE_DOM: Readonly<Record<MoldeDomEnum, string>> = {
    [MoldeDomEnum.DANO]: "Dano",
    [MoldeDomEnum.TESTE]: "Teste",
    [MoldeDomEnum.PROTECAO]: "Proteção",
    [MoldeDomEnum.CONTROLE]: "Controle",
    [MoldeDomEnum.PERCEPCAO]: "Percepção",
    [MoldeDomEnum.MOVIMENTO]: "Movimento",
    [MoldeDomEnum.SUSTENTO]: "Sustento",
    [MoldeDomEnum.DOMINIO]: "Domínio",
    [MoldeDomEnum.VITALIDADE]: "Vitalidade",
    [MoldeDomEnum.FENOMENO]: "Fenômeno",
};

// Energia máxima que cada Módulo tira, do VII ao Zero. Livro: "Custo".
export const CUSTO_MODULO: readonly number[] = [2, 3, 5, 7, 10, 13, 18, 25];

// O VII na forma natural não tem Módulo anterior.
export const CUSTO_NATURAL_VII = 1;

function criarDado(quantidade: number, faces: number): Dado {
    return { quantidade, faces };
}

// Daqui para baixo, as tabelas dos moldes, do VII ao I. O Módulo Zero usa a linha do I.
//
// Livro: "Dom".

export const DANO_DOM: readonly DadosDom[] = [
    { adormecido: [criarDado(1, 6)], desperto: [criarDado(2, 6)] },
    { adormecido: [criarDado(1, 8)], desperto: [criarDado(2, 8)] },
    { adormecido: [criarDado(1, 10)], desperto: [criarDado(2, 10)] },
    { adormecido: [criarDado(1, 12)], desperto: [criarDado(2, 12)] },
    { adormecido: [criarDado(1, 20)], desperto: [criarDado(2, 20)] },
    {
        adormecido: [criarDado(1, 20), criarDado(1, 10)],
        desperto: [criarDado(1, 20), criarDado(2, 10)],
    },
    { adormecido: [criarDado(2, 20)], desperto: [criarDado(3, 20)] },
];

export const SUSTENTO_VIDA: readonly DadosDom[] = [
    { adormecido: [criarDado(1, 4)], desperto: [criarDado(2, 4)] },
    { adormecido: [criarDado(1, 6)], desperto: [criarDado(2, 6)] },
    { adormecido: [criarDado(1, 8)], desperto: [criarDado(2, 8)] },
    { adormecido: [criarDado(1, 10)], desperto: [criarDado(2, 10)] },
    { adormecido: [criarDado(1, 12)], desperto: [criarDado(2, 12)] },
    {
        adormecido: [criarDado(1, 12), criarDado(1, 8)],
        desperto: [criarDado(1, 12), criarDado(2, 8)],
    },
    { adormecido: [criarDado(2, 12)], desperto: [criarDado(3, 12)] },
];

export const DEFESA_DOM: readonly number[] = [1, 1, 2, 2, 3, 3, 4];

// As linhas em que a Proteção de Defesa também sobe uma reação: VI, IV e II.
export const DEFESA_DOM_COM_REACAO: readonly number[] = [1, 3, 5];

// O que o Controle soma na DT de personagem.
export const CONTROLE_DOM: readonly number[] = [1, 3, 4, 6, 7, 9, 10];

// Vida máxima.
export const VITALIDADE_DOM: readonly number[] = [3, 6, 9, 12, 18, 24, 30];

// Metros da Percepção e do Fenômeno.
export const ALCANCE_DOM: readonly number[] = [3, 6, 9, 12, 18, 24, 30];

export const DURACAO_FENOMENO: readonly DuracaoFenomeno[] = [
    "1_TURNO", "1_TURNO", "1_MINUTO", "1_MINUTO", "1_MINUTO", "CENA", "CENA",
];

/** O LDA vende pelo dobro do que paga. */
function montarMercado(venda: number, patenteMinima: PatenteEnum): MercadoFragmento {
    return { venda, compra: venda * 2, patenteMinima };
}

// O Módulo Zero não é comprado nem vendido. Livro: "Fragmentos", "Compra e Venda".
export const MERCADO_FRAGMENTO: Readonly<
    Record<ModuloFragmentoEnum, MercadoFragmento | null>
> = {
    [ModuloFragmentoEnum.VII]: montarMercado(150, PatenteEnum.OPERADOR),
    [ModuloFragmentoEnum.VI]: montarMercado(300, PatenteEnum.EXPERIENTE),
    [ModuloFragmentoEnum.V]: montarMercado(500, PatenteEnum.VETERANO),
    [ModuloFragmentoEnum.IV]: montarMercado(1100, PatenteEnum.FORCA_TAREFA),
    [ModuloFragmentoEnum.III]: montarMercado(2300, PatenteEnum.FORCA_TAREFA_ESPECIAL),
    [ModuloFragmentoEnum.II]: montarMercado(4700, PatenteEnum.OPERACOES_ESPECIAIS),
    [ModuloFragmentoEnum.I]: montarMercado(10000, PatenteEnum.LIDER_OPERACIONAL),
    [ModuloFragmentoEnum.ZERO]: null,
};

// Nível de Ameaça da criatura em que o agente se transforma. Livro: "Metamorfose".
export const AMEACA_POR_MODULO: Readonly<Record<ModuloFragmentoEnum, NivelAmeacaEnum>> = {
    [ModuloFragmentoEnum.VII]: NivelAmeacaEnum.BAIXA,
    [ModuloFragmentoEnum.VI]: NivelAmeacaEnum.BAIXA,
    [ModuloFragmentoEnum.V]: NivelAmeacaEnum.MEDIA,
    [ModuloFragmentoEnum.IV]: NivelAmeacaEnum.ALTA,
    [ModuloFragmentoEnum.III]: NivelAmeacaEnum.ALTA,
    [ModuloFragmentoEnum.II]: NivelAmeacaEnum.EXTREMA,
    [ModuloFragmentoEnum.I]: NivelAmeacaEnum.CATASTROFICA,
    [ModuloFragmentoEnum.ZERO]: NivelAmeacaEnum.APOCALIPTICA,
};
