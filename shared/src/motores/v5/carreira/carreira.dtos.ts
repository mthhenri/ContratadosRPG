import type {
    AtributoEnum, PatenteEnum, SigiloApoioEnum, SituacaoNovoAgenteEnum, TipoMissaoEnum,
} from "../enums";

/** Entrada de `avaliarQuedaPatente`. */
export interface QuedaPatenteAvaliarDto {
    readonly prestigio: number;
    /** A patente que o agente tem hoje. */
    readonly patente: PatenteEnum;
    /** Ele já usou a missão da segunda chance. */
    readonly chanceUsada?: boolean;
}

/** Entrada de `calcularRecompensa`. */
export interface RecompensaCalcularDto {
    /** Patente antes da missão: a promoção não muda o salário dela. */
    readonly patente: PatenteEnum;
    readonly tipo: TipoMissaoEnum;
    /** Só na Campanha. */
    readonly diasPagos?: number;
    readonly cumprida: boolean;
}

export interface RecompensaDto {
    readonly salario: number;
    readonly prestigio: number;
}

/** Entrada de `avaliarPedidoApoio`. */
export interface PedidoApoioAvaliarDto {
    readonly patente: PatenteEnum;
    readonly sigilo: SigiloApoioEnum;
    readonly dinheiro: number;
    readonly divida?: number;
}

/** Como o pedido é pago, ou por que ele é negado. */
export type PedidoApoioDto =
    | { readonly aceito: true; readonly pago: number; readonly divida: number }
    | { readonly aceito: false; readonly motivo: "PATENTE" | "DIVIDA" };

/** Entrada de `calcularPrestigioNovoAgente`. */
export interface PrestigioNovoAgenteCalcularDto {
    /** Prestígio de cada membro, sem quem está saindo. */
    readonly prestigios: readonly number[];
    readonly situacao: SituacaoNovoAgenteEnum;
    readonly ehExperimento?: boolean;
}

/** Entrada de `calcularBonusMonetario`. */
export interface BonusMonetarioCalcularDto {
    readonly nivel: number;
    readonly prestigio: number;
}

/** Degrau da habilidade de um item de herança. */
export interface DegrauHerancaDto {
    readonly degrau: number;
    readonly nivelMinimo: number;
    readonly custoMaximo: number;
}

/** Entrada de `avaliarAposentadoria`. */
export interface AposentadoriaAvaliarDto {
    readonly mortaisAtivas: number;
    readonly traumasSemTratamento: number;
    readonly limiteTraumas: number;
}

/** O que sobra da vontade de quem morreu, até o fim da missão. */
export interface LegadoDto {
    readonly nome: string;
    /** Valor somado nos testes destes atributos. */
    readonly testes?: { readonly atributos: readonly AtributoEnum[]; readonly valor: number };
    readonly testeAtaque?: number;
    readonly danoAtaque?: number;
    readonly defesa?: number;
    readonly resistenciaDano?: number;
    readonly limiteGasto?: number;
    readonly iniciativa?: number;
    /** Valor nos testes para resistir a condições. */
    readonly resistirCondicoes?: number;
    /** Dados nos testes de Morrendo e nos de tirar alguém de Morrendo. */
    readonly dadosMorrendo?: number;
}
