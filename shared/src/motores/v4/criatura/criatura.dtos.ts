import type {
  CustoAcaoEnum,
  ModificadorCriaturaEnum,
  RegeneracaoIntensidadeEnum,
  RegeneracaoModoEnum,
  TenacidadeEnum,
  TipoDanoEnum,
} from '../../../enums';

/**
 * DTOs de entrada e saída das fórmulas de criatura (`regras/criatura`, m4-02). Mesma
 * convenção de `regras/agente/agente.dtos.ts`: funções puras recebem sempre um DTO tipado,
 * nunca uma cascata de primitivos soltos.
 *
 * Fonte das fórmulas: docs/core/guia_de_mestre-v4.2.0.md — "Guia de Criação de Ameaças". Em
 * conflito com o código, o documento vence (proibição #27) — mas quando o próprio documento
 * se contradiz entre a fórmula geral de uma seção e um número do exemplo "A Estátua", a
 * fórmula geral vence (ela é a regra reutilizável; o exemplo é uma aplicação pontual, mais
 * sujeita a erro de transcrição). A divergência Fraco +6/+5 e a narrativa de realocação
 * de Social permanecem sob revisão autoral; ver `docs/reviews/p-101-verificacao.md`.
 */

// ── Atributos ────────────────────────────────────────────────────────────────

export interface BaseLimiteAtributosObterDto {
  readonly vd: number;
}

export interface BaseLimiteAtributosDto {
  readonly base: number;
  readonly limite: number;
  readonly pontosAjuste: number;
}

// ── Modificadores ────────────────────────────────────────────────────────────

export interface ValorModificadorCalcularDto {
  readonly tipo: ModificadorCriaturaEnum;
  readonly vd: number;
}

// ── Saúde ────────────────────────────────────────────────────────────────────

export interface VidaMaximaCalcularDto {
  readonly vd: number;
  readonly tenacidade: TenacidadeEnum;
}

// ── Defesa ───────────────────────────────────────────────────────────────────

export interface DefesaBaseCalcularDto {
  readonly vd: number;
}

/** Entrada do recálculo de Vida e Defesa de uma criatura já criada, depois de mudar VD ou
 * Tenacidade: os valores novos de VD/Tenacidade e a Vida que a ficha tinha. */
export interface CriaturaVitalidadeRecalcularDto {
  readonly vd: number;
  readonly tenacidade: TenacidadeEnum;
  readonly vidaMaxima: number;
  readonly vidaAtual: number;
}

/** Vida Máxima e Defesa pela fórmula, e Vida atual deslocada na mesma diferença da máxima. */
export interface CriaturaVitalidadeRecalculadaDto {
  readonly vidaMaxima: number;
  readonly vidaAtual: number;
  readonly defesa: number;
}

// ── Resistências e Fraquezas ─────────────────────────────────────────────────

export interface LimiteResistenciasCalcularDto {
  readonly vd: number;
  /** Fraquezas declaradas além da 1ª — cada uma soma 25% ao Limite. */
  readonly quantidadeFraquezasExtras: number;
}

export interface CustoResistenciaCalcularDto {
  readonly valor: number;
  readonly tipo: TipoDanoEnum;
  /** `true` quando `valor` é de um subtipo específico (ex.: "Físico Cortante"), não do tipo amplo. */
  readonly ehSubtipo: boolean;
}

export interface FraquezaMinimoCalcularDto {
  /** Soma dos `valor` de todas as resistências declaradas da criatura. */
  readonly somaResistencias: number;
}

export interface FraquezaValidarDto {
  readonly valor: number;
  /** Soma dos `valor` de todas as resistências declaradas da criatura. */
  readonly somaResistencias: number;
}

// ── Regeneração ──────────────────────────────────────────────────────────────

export interface ValorRegeneracaoCalcularDto {
  readonly vidaMaxima: number;
  readonly intensidade: RegeneracaoIntensidadeEnum;
  readonly modo: RegeneracaoModoEnum;
}

// ── Deslocamento ─────────────────────────────────────────────────────────────

export interface DeslocamentoTerrestreSugerirDto {
  readonly destreza: number;
}

/** Faixa sugerida — nunca um valor único, porque o guia tabula uma faixa (ex.: "10–12m") e
 * escolher um ponto fixo dentro dela seria uma decisão arbitrária que não é do motor. */
export interface DeslocamentoSugeridoDto {
  readonly minimo: number;
  readonly maximo: number;
}

// ── Cadência / Iniciativa ────────────────────────────────────────────────────

export interface BonusIniciativaSugerirDto {
  readonly vd: number;
}

// ── Ataques ──────────────────────────────────────────────────────────────────

export interface DanoReferenciaObterDto {
  readonly vd: number;
  readonly custoAcao: CustoAcaoEnum;
}

export interface DanoReferenciaTurnoObterDto {
  readonly vd: number;
}

// ── Validação de coerência ───────────────────────────────────────────────────

export interface FichaCriaturaValidadaDto {
  readonly violacoes: readonly string[];
}
