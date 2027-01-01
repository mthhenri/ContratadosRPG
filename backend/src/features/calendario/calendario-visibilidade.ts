import type {
    CalendarioAnexoDto,
    CalendarioAnexoInternoRecuperadoDto,
    CalendarioEventoAutorValidarDto,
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
    const mestre = contexto.papel === TipoCampanhaMembroPapelEnum.MESTRE;

    return mestre;
}

export function podeEscrever(contexto: ContextoCalendario): boolean {
    const escreve = contexto.papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR;

    return escreve;
}

/** O Mestre altera qualquer acontecimento; quem escreve, só o que criou. */
export function podeEditarEvento(contexto: ContextoCalendario, evento: CalendarioEventoAutorValidarDto): boolean {
    const autor = podeEscrever(contexto) && evento.usuarioAutorId === contexto.usuarioId;
    const edita = ehMestre(contexto) || autor;

    return edita;
}

/**
 * Quem pede pode abrir o alvo? Documento: o mestre, ou um documento revelado. Página do
 * esquadrão: mestre ou jogador membro, nunca o espectador. Página privada: só o autor.
 */
export function podeAbrirAlvo(contexto: ContextoCalendario, alvo: AlvoDoAnexo): boolean {
    // Documento: o Mestre, ou um documento revelado.
    if (alvo.documentoId !== null) {
        const revelado = ehMestre(contexto) || alvo.documentoRevelado === true;
        return revelado;
    }

    // Nem documento nem página: não há o que abrir.
    if (alvo.paginaCadernoId === null) return false;

    // O espectador não acessa o Caderno (SYSTEM.SPEC §14), nem a própria página de antes.
    if (contexto.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) return false;

    // A página do esquadrão é de todos; a privada, só do autor.
    const abre = alvo.paginaTipo === TipoPaginaCadernoEnum.ESQUADRAO || alvo.paginaAutorId === contexto.usuarioId;

    return abre;
}

/**
 * Projeta o anexo para quem pede. **O alvo nunca vaza:** sem permissão de abrir, o anexo sai
 * `bloqueado`, sem título e sem id do alvo; na página privada alheia sai só o nome do autor.
 */
export function projetarAnexo(
    anexo: CalendarioAnexoInternoRecuperadoDto,
    contexto: ContextoCalendario,
): CalendarioAnexoDto {
    // Quem pede abre o alvo? Pode remover o anexo?
    const abre = podeAbrirAlvo(contexto, anexo);
    const autor = podeEscrever(contexto) && anexo.usuarioAutorId === contexto.usuarioId;
    const removivel = ehMestre(contexto) || autor;

    // Na página privada de outra pessoa, o que se mostra é de quem ela é.
    const paginaPrivadaAlheia =
        !abre &&
        anexo.tipo === TipoCalendarioAnexoEnum.PAGINA_CADERNO &&
        anexo.paginaTipo === TipoPaginaCadernoEnum.PRIVADA;

    // O anexo, sem nada do alvo quando quem pede não o abre.
    const calendarioAnexoDto: CalendarioAnexoDto = {
        id: anexo.id,
        tipo: anexo.tipo,
        eventoId: anexo.eventoId,
        anexoData: anexo.anexoData,
        usuarioAutorId: anexo.usuarioAutorId,
        removivel: removivel,
        bloqueado: !abre,
        titulo: abre ? anexo.alvoTitulo : null,
        documentoId: abre ? anexo.documentoId : null,
        paginaCadernoId: abre ? anexo.paginaCadernoId : null,
        paginaTipo: abre ? anexo.paginaTipo : null,
        autorNome: paginaPrivadaAlheia ? anexo.paginaAutorNome : null,
    };

    return calendarioAnexoDto;
}
