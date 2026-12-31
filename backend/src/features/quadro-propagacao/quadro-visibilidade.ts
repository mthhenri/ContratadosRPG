import type {
  QuadroAudienciaInternoDto,
  QuadroFioDto,
  QuadroFioInternoRecuperadoDto,
  QuadroLugarDto,
  QuadroLugarInternoRecuperadoDto,
  QuadroNotaDto,
  QuadroNotaInternoRecuperadaDto,
  QuadroPaginaDto,
  QuadroPaginaInternoRecuperadaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from '@contratados-rpg/shared/enums';

/**
 * Quem vê o quê no quadro, e quem recebe cada evento. Funções puras, usadas pela leitura REST
 * (`QuadroService`) e pela emissão (`QuadroPropagacaoService`) — as duas precisam da mesma regra.
 */

export interface LeitorQuadro {
  readonly usuarioId: number;
  readonly papel: TipoCampanhaMembroPapelEnum;
}

function ehMestre(leitor: LeitorQuadro): boolean {
  return leitor.papel === TipoCampanhaMembroPapelEnum.MESTRE;
}

/** Autor de um item "Só eu vejo": o autor (se ainda joga) e o mestre; o espectador, nunca. */
function podeVerPrivado(leitor: LeitorQuadro, usuarioAutorId: number): boolean {
  return (
    ehMestre(leitor) ||
    (leitor.papel === TipoCampanhaMembroPapelEnum.JOGADOR && leitor.usuarioId === usuarioAutorId)
  );
}

export function podeVerLugar(
  leitor: LeitorQuadro,
  lugar: QuadroLugarInternoRecuperadoDto,
): boolean {
  if (lugar.quadro === TipoQuadroEnum.MESTRE) {
    return ehMestre(leitor);
  }
  // Documento ocultado some do quadro dos jogadores para todos, sem perder o lugar.
  if (lugar.documento && !lugar.documento.revelado) {
    return false;
  }
  return lugar.privadoAutorId === null || podeVerPrivado(leitor, lugar.privadoAutorId);
}

export function podeVerNota(leitor: LeitorQuadro, nota: QuadroNotaInternoRecuperadaDto): boolean {
  if (nota.quadroOrigem === TipoQuadroEnum.MESTRE) {
    return ehMestre(leitor);
  }
  return !nota.privado || podeVerPrivado(leitor, nota.usuarioAutorId);
}

/** Página solta: só quem a veria presa. A do mestre nunca chega aos outros. */
export function podeVerPagina(
  leitor: LeitorQuadro,
  pagina: QuadroPaginaInternoRecuperadaDto,
): boolean {
  if (pagina.quadroOrigem === TipoQuadroEnum.MESTRE) {
    return ehMestre(leitor);
  }
  return (
    !pagina.privado ||
    (pagina.usuarioAutorId !== null && podeVerPrivado(leitor, pagina.usuarioAutorId))
  );
}

export function audienciaDaPagina(
  pagina: QuadroPaginaInternoRecuperadaDto,
): QuadroAudienciaInternoDto {
  if (pagina.quadroOrigem === TipoQuadroEnum.MESTRE) {
    return { alvo: 'MESTRE' };
  }
  return pagina.privado && pagina.usuarioAutorId !== null
    ? { alvo: 'PRIVADO', usuarioAutorId: pagina.usuarioAutorId }
    : { alvo: 'JOGADORES' };
}

export function projetarPagina(pagina: QuadroPaginaInternoRecuperadaDto): QuadroPaginaDto {
  return {
    id: pagina.id,
    tipo: pagina.tipo,
    titulo: pagina.titulo,
    conteudoMarkdown: pagina.conteudoMarkdown,
    usuarioAutorId: pagina.usuarioAutorId,
    autorNome: pagina.autorNome,
    privado: pagina.privado,
    createdDate: pagina.createdDate,
    updatedDate: pagina.updatedDate,
  };
}

export function audienciaDoLugar(
  lugar: QuadroLugarInternoRecuperadoDto,
): QuadroAudienciaInternoDto {
  if (lugar.quadro === TipoQuadroEnum.MESTRE) {
    return { alvo: 'MESTRE' };
  }
  return lugar.privadoAutorId === null
    ? { alvo: 'JOGADORES' }
    : { alvo: 'PRIVADO', usuarioAutorId: lugar.privadoAutorId };
}

/** Um fio é tão restrito quanto a ponta mais restrita. */
export function audienciaDoFio(fio: QuadroFioInternoRecuperadoDto): QuadroAudienciaInternoDto {
  const autores = new Set(
    [fio.origemPrivadoAutorId, fio.destinoPrivadoAutorId].filter(
      (autor): autor is number => autor !== null,
    ),
  );
  // Pontas privadas de autores diferentes: nenhum dos dois pode ver a do outro — só o mestre.
  if (fio.quadro === TipoQuadroEnum.MESTRE || autores.size > 1) {
    return { alvo: 'MESTRE' };
  }
  const [autor] = autores;
  return autor === undefined ? { alvo: 'JOGADORES' } : { alvo: 'PRIVADO', usuarioAutorId: autor };
}

export function audienciaDaNota(
  nota: QuadroNotaInternoRecuperadaDto,
  quadro: TipoQuadroEnum,
): QuadroAudienciaInternoDto {
  if (quadro === TipoQuadroEnum.MESTRE) {
    return { alvo: 'MESTRE' };
  }
  return nota.privado
    ? { alvo: 'PRIVADO', usuarioAutorId: nota.usuarioAutorId }
    : { alvo: 'JOGADORES' };
}

export function projetarLugar(lugar: QuadroLugarInternoRecuperadoDto): QuadroLugarDto {
  return {
    id: lugar.id,
    tipoItem: lugar.tipoItem,
    posicaoX: lugar.posicaoX,
    posicaoY: lugar.posicaoY,
    largura: lugar.largura,
    rotacao: lugar.rotacao,
    categoriaId: lugar.categoriaId,
    dosJogadores: lugar.dosJogadores,
    createdDate: lugar.createdDate,
    presoPorNome: lugar.presoPorNome,
    presoPeloMestre: lugar.presoPeloMestre,
    quando: lugar.quando,
    linhaZonaId: lugar.linhaZonaId,
    nota: lugar.nota,
    documento: lugar.documento,
    pagina: lugar.pagina,
  };
}

export function projetarFio(fio: QuadroFioInternoRecuperadoDto): QuadroFioDto {
  return {
    id: fio.id,
    lugarOrigemId: fio.lugarOrigemId,
    lugarDestinoId: fio.lugarDestinoId,
    rotulo: fio.rotulo,
    duvida: fio.duvida,
    ancoraOrigem: fio.ancoraOrigem,
    // Trecho e ponto saem só da origem.
    ancoraDestino: null,
  };
}

export function projetarNota(nota: QuadroNotaInternoRecuperadaDto): QuadroNotaDto {
  return {
    id: nota.id,
    quadroOrigem: nota.quadroOrigem,
    titulo: nota.titulo,
    conteudoMarkdown: nota.conteudoMarkdown,
    usuarioAutorId: nota.usuarioAutorId,
    autorNome: nota.autorNome,
    privado: nota.privado,
    createdDate: nota.createdDate,
    updatedDate: nota.updatedDate,
  };
}
