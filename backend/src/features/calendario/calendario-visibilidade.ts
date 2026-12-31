import type {
  CalendarioAnexoDto,
  CalendarioAnexoInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/calendario';
import {
  TipoCalendarioAnexoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoPaginaCadernoEnum,
} from '@contratados-rpg/shared/enums';

/** Quem pede, no recorte do calendário. */
export interface ContextoCalendario {
  readonly usuarioId: number;
  readonly papel: TipoCampanhaMembroPapelEnum;
}

type AlvoDoAnexo = Pick<
  CalendarioAnexoInternoRecuperadoDto,
  'documentoRevelado' | 'paginaTipo' | 'paginaAutorId' | 'documentoId' | 'paginaCadernoId'
>;

export function ehMestre(contexto: ContextoCalendario): boolean {
  return contexto.papel === TipoCampanhaMembroPapelEnum.MESTRE;
}

export function podeEscrever(contexto: ContextoCalendario): boolean {
  return contexto.papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR;
}

/**
 * Quem pede pode abrir o alvo? Documento: o mestre, ou um documento revelado. Página do
 * esquadrão: mestre ou jogador membro, nunca o espectador. Página privada: só o autor.
 */
export function podeAbrirAlvo(contexto: ContextoCalendario, alvo: AlvoDoAnexo): boolean {
  if (alvo.documentoId !== null) {
    return ehMestre(contexto) || alvo.documentoRevelado === true;
  }
  if (alvo.paginaCadernoId !== null) {
    // O espectador não acessa o Caderno (SYSTEM.SPEC §14), nem a própria página de antes.
    if (contexto.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) {
      return false;
    }
    if (alvo.paginaTipo === TipoPaginaCadernoEnum.ESQUADRAO) {
      return true;
    }
    return alvo.paginaAutorId === contexto.usuarioId;
  }
  return false;
}

/**
 * Projeta o anexo para quem pede. **O alvo nunca vaza:** sem permissão de abrir, o anexo sai
 * `bloqueado`, sem título e sem id do alvo; na página privada alheia sai só o nome do autor.
 */
export function projetarAnexo(
  anexo: CalendarioAnexoInternoRecuperadoDto,
  contexto: ContextoCalendario,
): CalendarioAnexoDto {
  const abre = podeAbrirAlvo(contexto, anexo);
  const removivel =
    ehMestre(contexto) || (podeEscrever(contexto) && anexo.usuarioAutorId === contexto.usuarioId);
  const base = {
    id: anexo.id,
    tipo: anexo.tipo,
    eventoId: anexo.eventoId,
    anexoData: anexo.anexoData,
    usuarioAutorId: anexo.usuarioAutorId,
    removivel,
  };
  if (!abre) {
    const paginaPrivadaAlheia =
      anexo.tipo === TipoCalendarioAnexoEnum.PAGINA_CADERNO &&
      anexo.paginaTipo === TipoPaginaCadernoEnum.PRIVADA;
    return {
      ...base,
      bloqueado: true,
      titulo: null,
      documentoId: null,
      paginaCadernoId: null,
      paginaTipo: null,
      autorNome: paginaPrivadaAlheia ? anexo.paginaAutorNome : null,
    };
  }
  return {
    ...base,
    bloqueado: false,
    titulo: anexo.alvoTitulo,
    documentoId: anexo.documentoId,
    paginaCadernoId: anexo.paginaCadernoId,
    paginaTipo: anexo.paginaTipo,
    autorNome: null,
  };
}
