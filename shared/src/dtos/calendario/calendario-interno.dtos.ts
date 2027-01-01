import type { TipoCalendarioAnexoEnum, TipoPaginaCadernoEnum } from '../../enums';

/** DTOs internos (service ↔ repository) do calendário. Nunca saem pela API. */

export interface CalendarioEventoInternoRecuperadoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
  readonly titulo: string;
  readonly descricao: string | null;
  readonly inicioData: string;
  readonly fimData: string | null;
  readonly cor: string;
  readonly oculto: boolean;
}

export interface CalendarioEventoInternoListarDto {
  readonly campanhaId: number;
  readonly inicioData: string;
  readonly fimData: string;
  /** `true` inclui os ocultos (só o mestre). */
  readonly incluiOcultos: boolean;
}

export interface CalendarioEventoInternoCriarDto {
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
  readonly titulo: string;
  readonly descricao: string | null;
  readonly inicioData: string;
  readonly fimData: string | null;
  readonly cor: string;
  readonly oculto: boolean;
}

export interface CalendarioEventoInternoAlterarDto {
  readonly id: number;
  readonly titulo: string;
  readonly descricao: string | null;
  readonly inicioData: string;
  readonly fimData: string | null;
  readonly cor: string;
}

export interface CalendarioEventoOcultoInternoAlterarDto {
  readonly id: number;
  readonly oculto: boolean;
}

export interface CalendarioHojeInternoAlterarDto {
  readonly campanhaId: number;
  readonly hojeData: string | null;
}

/** Anexo como persistido, com o que a service precisa para decidir a visibilidade do alvo. */
export interface CalendarioAnexoInternoRecuperadoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
  readonly tipo: TipoCalendarioAnexoEnum;
  readonly eventoId: number | null;
  readonly anexoData: string | null;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
  readonly alvoTitulo: string;
  /** Só documento: revelado à mesa. */
  readonly documentoRevelado: boolean | null;
  /** Só página: esquadrão ou privada, e o autor (o esquadrão não tem autor individual). */
  readonly paginaTipo: TipoPaginaCadernoEnum | null;
  readonly paginaAutorId: number | null;
  readonly paginaAutorNome: string | null;
}

export interface CalendarioAnexoInternoListarDto {
  readonly campanhaId: number;
  readonly eventoIds: readonly number[];
  readonly inicioData: string;
  readonly fimData: string;
}

export interface CalendarioAnexoInternoCriarDto {
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
  readonly tipo: TipoCalendarioAnexoEnum;
  readonly eventoId: number | null;
  readonly anexoData: string | null;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
}

export interface CalendarioAnexoInternoContarDto {
  readonly campanhaId: number;
  readonly eventoId: number | null;
  readonly anexoData: string | null;
}

/** Alvo do anexo, lido só para decidir se quem atrela pode abri-lo. */
export interface CalendarioAlvoInternoRecuperarDto {
  readonly campanhaId: number;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
}

export interface CalendarioHojeInternoRecuperarDto {
  readonly campanhaId: number;
}

export interface CalendarioEventoInternoRecuperarDto {
  readonly id: number;
}

export interface CalendarioAnexoInternoRecuperarDto {
  readonly id: number;
}

/** Soft delete dos anexos presos a um acontecimento excluído. */
export interface CalendarioEventoAnexosInternoExcluirDto {
  readonly eventoId: number;
}

/** O mesmo alvo já está preso ao mesmo lugar? */
export interface CalendarioAnexoInternoExistirDto {
  readonly campanhaId: number;
  readonly eventoId: number | null;
  readonly anexoData: string | null;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
}

/** O alvo (documento ou página) como persistido, sem o lugar nem o autor do anexo. */
export interface CalendarioAlvoInternoRecuperadoDto {
  readonly campanhaId: number;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
  readonly alvoTitulo: string;
  readonly documentoRevelado: boolean | null;
  readonly paginaTipo: TipoPaginaCadernoEnum | null;
  readonly paginaAutorId: number | null;
  readonly paginaAutorNome: string | null;
}

/** Quais anexos apontam para uma página: pergunta interna de quem avisa que a página mudou. */
export interface CalendarioAnexoInternoPaginaDto {
  readonly paginaCadernoId: number;
}

/**
 * Onde os anexos de uma página aparecem: `publico` (preso a um dia ou a acontecimento visível) e/ou
 * `oculto` (preso a acontecimento oculto, que só o mestre vê). Sem nenhum, ninguém precisa ser avisado.
 */
export interface CalendarioAnexoPaginaVisibilidadeDto {
  readonly publico: boolean;
  readonly oculto: boolean;
}

/** Operação interna: a página (privacidade ou exclusão) mudou e o calendário deve avisar quem a vê anexada. */
export interface CalendarioPaginaInternoAnunciarDto {
  readonly campanhaId: number;
  readonly paginaCadernoId: number;
}

/** De qual campanha é o membro que está pedindo. */
export interface CalendarioMembroRecuperarDto {
  readonly campanhaId: number;
}

/** O período que a tela pede para ler. */
export interface CalendarioJanelaValidarDto {
  readonly inicioData: string;
  readonly fimData: string;
}

/** Quem criou o acontecimento, para saber quem pode alterá-lo. */
export interface CalendarioEventoAutorValidarDto {
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
}

/** Os textos, o período e a cor de um acontecimento, como vieram. */
export interface CalendarioEventoTextoValidarDto {
  readonly titulo: string;
  readonly descricao?: string | null;
  readonly inicioData: string;
  readonly fimData?: string | null;
  readonly cor: string;
}

/** Os mesmos campos, já do jeito que se gravam. */
export interface CalendarioEventoTextoValidadoDto {
  readonly titulo: string;
  readonly descricao: string | null;
  readonly fimData: string | null;
  readonly cor: string;
}

/** Onde e o que se quer anexar: um dia ou um acontecimento, um documento ou uma página. */
export interface CalendarioAnexoValidarDto {
  readonly tipo: TipoCalendarioAnexoEnum;
  readonly eventoId: number | null;
  readonly anexoData: string | null;
  readonly documentoId: number | null;
  readonly paginaCadernoId: number | null;
}
