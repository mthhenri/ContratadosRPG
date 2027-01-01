import type { TipoCalendarioAnexoEnum, TipoPaginaCadernoEnum } from '../../enums';

/**
 * DTOs do calendário do mundo do jogo (spec `calendario-campanha-mundo`). As datas são sempre texto
 * `AAAA-MM-DD` (data de calendário pura, nunca instante); a aritmética vive em
 * `validators/calendario.data.ts`. Cor `#rrggbb` minúscula. Limites em `validators/calendario.*`.
 */

/** Um anexo já resolvido para quem pede. Sem permissão de abrir o alvo, vem `bloqueado` e sem título. */
export interface CalendarioAnexoDto {
  readonly id: number;
  readonly tipo: TipoCalendarioAnexoEnum;
  /** Preso a um acontecimento, ou `null` quando preso ao dia. */
  readonly eventoId: number | null;
  /** Dia (`AAAA-MM-DD`) a que está preso, ou `null` quando preso a um acontecimento. */
  readonly anexoData: string | null;
  readonly usuarioAutorId: number;
  /** `true` quando quem pede não pode abrir o alvo: título e id do alvo nunca saem. */
  readonly bloqueado: boolean;
  readonly titulo: string | null;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
  /** Só em `PAGINA_CADERNO`: esquadrão ou privada (o tipo não vaza o id nem o título). */
  readonly paginaTipo: TipoPaginaCadernoEnum | null;
  /** Só na página privada alheia bloqueada: "página pessoal de <nome>". */
  readonly autorNome: string | null;
  /** O usuário que pede pode remover (autor do anexo ou mestre). */
  readonly removivel: boolean;
}

export interface CalendarioEventoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
  readonly titulo: string;
  readonly descricao: string | null;
  readonly inicioData: string;
  /** `null` = vale só o dia de início. */
  readonly fimData: string | null;
  readonly cor: string;
  /** Oculto dos jogadores; só o mestre o recebe. */
  readonly oculto: boolean;
  /** O usuário que pede pode editar e remover (autor ou mestre). */
  readonly editavel: boolean;
  readonly anexos: readonly CalendarioAnexoDto[];
}

/** Entrada da leitura do calendário numa janela (mês ou agenda); datas inclusivas. */
export interface CalendarioRecuperarDto {
  readonly campanhaId: number;
  readonly inicioData: string;
  readonly fimData: string;
}

/** O calendário no recorte de quem pede. */
export interface CalendarioRecuperadoDto {
  readonly campanhaId: number;
  /** O "hoje" do jogo, ou `null` enquanto o mestre não o definiu. */
  readonly hojeData: string | null;
  readonly inicioData: string;
  readonly fimData: string;
  /** Acontecimentos que tocam a janela. */
  readonly eventos: readonly CalendarioEventoDto[];
  /** Anexos presos a dias da janela. */
  readonly anexosDoDia: readonly CalendarioAnexoDto[];
  readonly podeAlterarHoje: boolean;
  readonly podeCriar: boolean;
}

export interface CalendarioHojeAlterarDto {
  readonly campanhaId: number;
  /** `null` limpa o "hoje". */
  readonly hojeData: string | null;
}

export interface CalendarioHojeAlteradoDto {
  readonly campanhaId: number;
  readonly hojeData: string | null;
}

export interface CalendarioEventoCriarDto {
  readonly campanhaId: number;
  readonly titulo: string;
  readonly descricao?: string | null;
  readonly inicioData: string;
  readonly fimData?: string | null;
  readonly cor: string;
  /** Só o mestre pode criar oculto. */
  readonly oculto: boolean;
}

export interface CalendarioEventoCriadoDto {
  readonly id: number;
  readonly campanhaId: number;
}

export interface CalendarioEventoAlterarDto {
  readonly id: number;
  readonly titulo: string;
  readonly descricao?: string | null;
  readonly inicioData: string;
  readonly fimData?: string | null;
  readonly cor: string;
}

export interface CalendarioEventoAlteradoDto {
  readonly id: number;
  readonly campanhaId: number;
}

export interface CalendarioEventoOcultoAlterarDto {
  readonly id: number;
  readonly oculto: boolean;
}

export interface CalendarioEventoOcultoAlteradoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly oculto: boolean;
}

export interface CalendarioEventoExcluirDto {
  readonly id: number;
}

/**
 * Atrela um alvo a um dia (`anexoData`) ou a um acontecimento (`eventoId`) — exatamente um dos dois —
 * e aponta para um documento ou uma página — exatamente um dos dois, coerente com `tipo`.
 */
export interface CalendarioAnexoCriarDto {
  readonly campanhaId: number;
  readonly tipo: TipoCalendarioAnexoEnum;
  readonly eventoId: number | null;
  readonly anexoData: string | null;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
}

export interface CalendarioAnexoCriadoDto {
  readonly id: number;
  readonly campanhaId: number;
}

export interface CalendarioAnexoExcluirDto {
  readonly id: number;
}

/**
 * Evento de tempo real `calendario:alterado`: invalidador SEM dados — só avisa que o calendário da
 * campanha mudou e cada cliente refaz o GET no próprio recorte.
 */
export interface CalendarioAlteradoDto {
  readonly campanhaId: number;
}
