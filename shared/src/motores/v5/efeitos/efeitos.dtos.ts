import type {
    AlcanceEnum, AlvoEfeitoEnum, AtributoEnum, CondicaoEnum, NumeroEfeitoEnum, PeriodoUsoEnum,
} from "../enums";

/**
 * O que uma habilidade, uma Maestria ou um item muda na mesa: um número ou uma condição. O motor só
 * informa. Quem usa diz se o efeito vale agora.
 */
export interface EfeitoMesaDto {
    readonly em: AlvoEfeitoEnum;
    /** A situação em que ele vale, quando não é sempre. */
    readonly quando?: string;
    readonly numero?: NumeroEfeitoEnum;
    readonly valor?: number;
    /** O atributo do teste, quando o efeito só vale nele. */
    readonly atributo?: AtributoEnum;
    readonly condicao?: CondicaoEnum;
    /** 0 vale só contra este ataque; `null` dura a cena ou até alguém tirar. */
    readonly turnos?: number | null;
    /** O atributo com que o alvo resiste. */
    readonly resiste?: AtributoEnum;
}

/** Quantas vezes se usa, e em quanto tempo volta. */
export interface LimiteUsoDto {
    readonly usos: number;
    readonly periodo: PeriodoUsoEnum;
}

/** Um teste fixo que um item pede. */
export interface TesteItemDto {
    readonly atributo: AtributoEnum;
    readonly dt: number;
    /** O que é preciso ter para testar assim. */
    readonly com?: string;
}

export interface CorridaCalcularDto {
    readonly nivel: number;
    readonly vigor: number;
    /** Corridas que o agente já fez nesta cena. */
    readonly feitas: number;
}

export interface CorridaCalculadaDto {
    readonly dt: number;
    /** Corridas por cena antes de a DT subir. */
    readonly livres: number;
}

export interface CorridaAvaliarDto {
    readonly total: number;
    readonly dt: number;
    readonly critico: boolean;
    /** Metros de deslocamento do agente. */
    readonly deslocamento: number;
}

export interface CorridaAvaliadaDto {
    readonly metros: number;
    readonly turnosCansado: number;
}

export interface DadosAlcanceCalcularDto {
    /** Até onde a arma ataca sem penalidade. */
    readonly alcance: AlcanceEnum;
    readonly distancia: AlcanceEnum;
    readonly olhoFixo?: boolean;
}

export interface DefeitoExplosivoDto {
    readonly nome: string;
    /** `false` quando ele não detona. */
    readonly detona: boolean;
    /** Turnos até detonar. */
    readonly atraso: number;
    /** Divide o dano por 2, para baixo, e tira a condição. */
    readonly fraco: boolean;
    /** Metros a mais ou a menos no raio. */
    readonly raio: number;
    /** Metade do dano volta em quem lançou. */
    readonly coice: boolean;
    /** Deixa Surdos todos até o dobro do raio, por estes turnos. */
    readonly turnosSurdo: number;
}
