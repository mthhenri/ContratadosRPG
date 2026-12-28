import { NOME_ATRIBUTO } from "../atributos";
import type { ContaDto, NumeroAlvoDto } from "../comum";
import {
    AlcanceEnum, AtributoEnum, NumeroAgenteEnum, SubtipoDanoEnum, TipoDanoEnum,
} from "../enums";
import type { TipoDanoCompletoDto } from "../equipamento";
import type { AgenteCalculadoDto } from "./ficha.dtos";

const {
    ATRIBUTO, BLOQUEAR, DADOS_INICIATIVA, DADOS_TESTE, DEFESA, DESLOCAMENTO, DT_ATRIBUTO,
    DT_PERSONAGEM, ENERGIA_MAXIMA, ESQUIVAR, INVENTARIO, LIMITE_AMPLIFICADORES, LIMITE_GASTO,
    LIMITE_TRAUMAS, RESISTENCIA_DANO, RESISTENCIA_TIPO, RESISTIR, UNIDADE_ENERGIA, VALOR_INICIATIVA,
    VALOR_TESTE, VIDA_MAXIMA, VIDA_POR_NIVEL,
} = NumeroAgenteEnum;

/** Os números que aceitam ajuste na mão (autor, 28/12/2026). */
export const NUMEROS_AJUSTAVEIS: readonly NumeroAgenteEnum[] = [
    ATRIBUTO, VIDA_MAXIMA, ENERGIA_MAXIMA, LIMITE_GASTO, DEFESA, ESQUIVAR, BLOQUEAR, RESISTIR,
    RESISTENCIA_DANO, RESISTENCIA_TIPO, DESLOCAMENTO, INVENTARIO, DT_ATRIBUTO, DT_PERSONAGEM,
];

export const NOME_TIPO_DANO: Readonly<Record<TipoDanoEnum, string>> = {
    [TipoDanoEnum.FISICO]: "Físico",
    [TipoDanoEnum.BALISTICO]: "Balístico",
    [TipoDanoEnum.EXPLOSAO]: "Explosão",
    [TipoDanoEnum.QUIMICO]: "Químico",
    [TipoDanoEnum.MENTAL]: "Mental",
};

export const NOME_SUBTIPO_DANO: Readonly<Record<SubtipoDanoEnum, string>> = {
    [SubtipoDanoEnum.CORTE]: "Corte",
    [SubtipoDanoEnum.IMPACTO]: "Impacto",
    [SubtipoDanoEnum.PERFURACAO]: "Perfuração",
    [SubtipoDanoEnum.FOGO]: "Fogo",
    [SubtipoDanoEnum.FRIO]: "Frio",
    [SubtipoDanoEnum.ELETRICO]: "Elétrico",
    [SubtipoDanoEnum.ACIDO]: "Ácido",
    [SubtipoDanoEnum.TOXICO]: "Tóxico",
};

export const NOME_ALCANCE: Readonly<Record<AlcanceEnum, string>> = {
    [AlcanceEnum.CORPO_A_CORPO]: "Corpo a corpo",
    [AlcanceEnum.CURTO]: "Curto",
    [AlcanceEnum.MEDIO]: "Médio",
    [AlcanceEnum.LONGO]: "Longo",
    [AlcanceEnum.LONGINQUO]: "Longínquo",
};

/** O tipo de um dano como no livro: "Químico[Fogo]". */
export function nomearTipoDano({ tipo, subtipo }: TipoDanoCompletoDto): string {
    return NOME_TIPO_DANO[tipo] + (subtipo ? `[${NOME_SUBTIPO_DANO[subtipo]}]` : "");
}

const NOME_NUMERO: Readonly<Record<NumeroAgenteEnum, string>> = {
    [VIDA_MAXIMA]: "Vida máxima",
    [VIDA_POR_NIVEL]: "Vida por Nível",
    [ENERGIA_MAXIMA]: "Energia máxima",
    [LIMITE_GASTO]: "Limite de gasto",
    [UNIDADE_ENERGIA]: "Energia por descanso",
    [DEFESA]: "Defesa",
    [ESQUIVAR]: "Esquivar",
    [BLOQUEAR]: "Bloquear",
    [RESISTIR]: "Resistir",
    [RESISTENCIA_DANO]: "Resistência a dano",
    [DT_PERSONAGEM]: "DT de personagem",
    [DESLOCAMENTO]: "Deslocamento",
    [INVENTARIO]: "Inventário",
    [DADOS_INICIATIVA]: "Dados de Iniciativa",
    [VALOR_INICIATIVA]: "Bônus de Iniciativa",
    [LIMITE_AMPLIFICADORES]: "Limite de Amplificadores",
    [LIMITE_TRAUMAS]: "Limite de Traumas",
    [ATRIBUTO]: "Atributo",
    [DADOS_TESTE]: "Dados do teste",
    [VALOR_TESTE]: "Bônus do teste",
    [DT_ATRIBUTO]: "DT",
    [RESISTENCIA_TIPO]: "Resistência",
};

/** Nome de um número da ficha, com o atributo ou o tipo de dano: "DT de Força". */
export function nomearNumero({ numero, atributo, tipoDano }: NumeroAlvoDto): string {
    if (numero === ATRIBUTO && atributo) return NOME_ATRIBUTO[atributo];
    if (atributo) return `${NOME_NUMERO[numero]} de ${NOME_ATRIBUTO[atributo]}`;
    if (tipoDano === TipoDanoEnum.MENTAL) return "Resistência Mental";
    return tipoDano ? `${NOME_NUMERO[numero]} a ${NOME_TIPO_DANO[tipoDano]}` : NOME_NUMERO[numero];
}

/** A conta aberta de um número da ficha, ou `null` no que só existe dentro de outra conta. */
export function obterContaNumero(
    agente: AgenteCalculadoDto, { numero, atributo, tipoDano }: NumeroAlvoDto,
): ContaDto | null {
    switch (numero) {
        case ATRIBUTO: return atributo ? agente.contasAtributos[atributo] : null;
        case DADOS_TESTE: return atributo ? agente.testes[atributo].dados : null;
        case VALOR_TESTE: return atributo ? agente.testes[atributo].valor : null;
        case DT_ATRIBUTO: return atributo ? agente.dts[atributo] : null;
        case RESISTENCIA_TIPO: return tipoDano ? agente.resistencias.tipos[tipoDano] : null;
        case VIDA_MAXIMA: return agente.vidaMaxima;
        case ENERGIA_MAXIMA: return agente.energiaMaxima;
        case LIMITE_GASTO: return agente.limiteGasto;
        case DEFESA: return agente.defesa;
        case ESQUIVAR: return agente.reacoes.ESQUIVAR;
        case BLOQUEAR: return agente.reacoes.BLOQUEAR;
        case RESISTIR: return agente.reacoes.RESISTIR;
        case RESISTENCIA_DANO: return agente.resistencias.dano;
        case DT_PERSONAGEM: return agente.dtPersonagem;
        case DESLOCAMENTO: return agente.deslocamento;
        case INVENTARIO: return agente.inventarioMaximo;
        case DADOS_INICIATIVA: return agente.dadosIniciativa;
        case VALOR_INICIATIVA: return agente.valorIniciativa;
        case LIMITE_AMPLIFICADORES: return agente.limiteAmplificadores;
        case LIMITE_TRAUMAS: return agente.limiteTraumas;
        case UNIDADE_ENERGIA: return agente.unidadesDescanso.energia;
        case VIDA_POR_NIVEL: return null;
        default: throw new RangeError(`Número desconhecido: ${String(numero)}`);
    }
}

/** Todos os números que têm conta própria, um por atributo e por tipo de dano. */
export function listarNumeros(): readonly NumeroAlvoDto[] {
    return Object.values(NumeroAgenteEnum).flatMap((numero): readonly NumeroAlvoDto[] => {
        if (numero === VIDA_POR_NIVEL) return [];
        if ([ATRIBUTO, DADOS_TESTE, VALOR_TESTE, DT_ATRIBUTO].includes(numero)) {
            return Object.values(AtributoEnum).map((atributo) => ({ numero, atributo }));
        }
        return numero === RESISTENCIA_TIPO
            ? Object.values(TipoDanoEnum).map((tipoDano) => ({ numero, tipoDano })) : [{ numero }];
    });
}
