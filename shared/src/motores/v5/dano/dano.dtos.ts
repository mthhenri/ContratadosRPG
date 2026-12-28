import type { AtributosDto } from "../atributos";
import type { ContaFormulaDto, DadoDto, ParcelaDto, ParcelaFormulaDto } from "../comum";
import type { ItemAgenteDto, TipoDanoCompletoDto } from "../equipamento";
import type { AlcanceEnum, AtributoEnum, CondicaoEnum } from "../enums";

/** Um valor de dano que já saiu, com o tipo dele. */
export interface DanoTipadoDto {
    readonly dano: number;
    readonly tipo: TipoDanoCompletoDto | null;
}

/** Troca de tipo da arma: metade do dano na compra, o dano inteiro no 3º empilhamento. */
export interface TrocaTipoDto {
    readonly tipo: TipoDanoCompletoDto;
    readonly inteira: boolean;
}

/** Dano de um ataque: a fórmula aberta, o tipo da base e a troca. */
export interface DanoAtaqueDto {
    readonly formula: ContaFormulaDto;
    /** Tipo do dano que não foi trocado; com a troca inteira, já é o novo. `null` sem tipo. */
    readonly tipo: TipoDanoCompletoDto | null;
    readonly troca: TrocaTipoDto | null;
    /** Base da arma, com o par, antes da Potência e da Pesada: é o que as modificações olham. */
    readonly base: DadoDto;
}

/** Como o item está sendo usado no ataque. */
export interface AtaqueMontarDto {
    readonly arma: ItemAgenteDto;
    /** Munição usada, quando a arma pede. */
    readonly municao?: ItemAgenteDto;
    /** Atributos já com as lesões Mortais. */
    readonly atributos: AtributosDto;
    /** Escudo arremessado no lugar de golpear. */
    readonly arremesso?: boolean;
    /** Dano que vem de fora do item, como o Peso do Corpo. */
    readonly parcelasDano?: readonly ParcelaFormulaDto[];
    /** Degraus que o dado da arma sobe depois das modificações (Adrenalina). */
    readonly degraus?: number;
}

/** O que as modificações somam no teste de ataque. */
export interface BonusTesteAtaqueDto {
    readonly atributo: AtributoEnum;
    readonly dados: readonly ParcelaDto[];
    readonly valor: readonly ParcelaDto[];
}

/** Condição que o ataque aplica. */
export interface CondicaoAtaqueDto {
    readonly condicao: CondicaoEnum;
    readonly origem: string;
    readonly dt: number;
    /** Dado de cada acúmulo, nas condições de dano; `null` nas de controle. */
    readonly dadoPorAcumulo: DadoDto | null;
    readonly turnos: number;
}

/** Entrada de `listarCondicoesAtaque`. */
export interface CondicoesAtaqueListarDto {
    readonly ataque: AtaqueMontarDto;
    readonly dtIntelecto: number;
    /** Dilacerar: DT de Força no Sangramento corpo a corpo, no lugar da de Intelecto. */
    readonly dtForcaSangramento?: number;
}

/** Entrada de `listarCondicoesExplosivo`. */
export interface CondicoesExplosivoListarDto {
    readonly explosivo: ItemAgenteDto;
    readonly dtIntelecto: number;
}

/** Efeitos da munição que não são condição nem dano. */
export interface EfeitoMunicaoDto {
    readonly cenas: number;
    /** Turnos em que o alvo não recupera Vida sozinho. */
    readonly turnosSelante: number;
    /** A Supressora age no crítico; com 3 empilhamentos, em todo acerto. */
    readonly supressora: "CRITICO" | "ACERTO" | null;
}

/** Entrada de `calcularCondicaoDano`: o turno de quem está sob uma condição de dano. */
export interface CondicaoDanoCalcularDto {
    /** Soma dos dados de todos os acúmulos. */
    readonly dano: number;
    /** Resistência ao tipo mais resistência a dano. */
    readonly resistencia: number;
    readonly fraqueza?: number;
}

/** Um explosivo pronto para o arremesso. */
export interface ExplosivoCalculadoDto {
    /** `null` na Fumaça. */
    readonly dano: DanoAtaqueDto | null;
    readonly teste: BonusTesteAtaqueDto;
    readonly alcance: AlcanceEnum | null;
    readonly raio: number;
    /** Dados a menos no teste de quem reage. */
    readonly dadosReacaoAlvo: number;
    /** Turnos da área que continua; 0 quando ela não fica. */
    readonly turnosArea: number;
    /** Metros até onde o Posicionável é detonado; `null` sem ele. */
    readonly metrosDetonacao: number | null;
    /** O que o Posicionável soma na DT para ser percebido; `null` sem ele. */
    readonly bonusDtPerceber: number | null;
}

/** Entrada de `calcularExplosivo`. */
export interface ExplosivoCalcularDto {
    readonly explosivo: ItemAgenteDto;
    /** Bazuca que dispara o Míssil. */
    readonly lancador?: ItemAgenteDto;
    /** Dano que vem de fora do item, como o Reforço. */
    readonly parcelasDano?: readonly ParcelaFormulaDto[];
}
