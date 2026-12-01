import type {
  QuadroAcaoDto,
  QuadroDto,
  QuadroFioEventoDto,
  QuadroItemEventoDto,
  QuadroLugarEventoDto,
  QuadroRemocaoEventoDto,
  QuadroZonaEventoDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { QuadroAcaoEnum } from '@contratados-rpg/shared/enums';

import { ehPrivado, tituloDoLugar } from './quadro-apresentacao';

/** A última coisa que alguém fez, para a linha "No quadro" (`quadro-06`). */
export interface UltimaAcaoNoQuadro {
  readonly usuarioId: number;
  /** Sem o nome: "moveu “Chave”". */
  readonly texto: string;
}

/** Títulos já vistos: quando o evento de remoção chega, o item pode ter saído da tela. */
export type TitulosDoQuadro = Map<string, string>;

export type EventoComAcao =
  | { readonly tipo: 'lugar'; readonly evento: QuadroLugarEventoDto }
  | { readonly tipo: 'item'; readonly evento: QuadroItemEventoDto }
  | { readonly tipo: 'fio'; readonly evento: QuadroFioEventoDto }
  | { readonly tipo: 'zona'; readonly evento: QuadroZonaEventoDto }
  | { readonly tipo: 'removido'; readonly evento: QuadroRemocaoEventoDto };

export function registrarTitulos(titulos: TitulosDoQuadro, quadro: QuadroDto): void {
  for (const lugar of quadro.lugares) titulos.set(`lugar:${lugar.id}`, tituloDoLugar(lugar));
  for (const zona of quadro.zonas) titulos.set(`zona:${zona.id}`, zona.nome);
}

/** A ação toca algo "Só eu vejo": a nota, a página, o lugar delas ou um fio nelas. */
export function ehAcaoPrivada(entrada: EventoComAcao, quadro: QuadroDto | undefined): boolean {
  const privado = (lugarId: number): boolean => {
    const lugar = quadro?.lugares.find((candidato) => candidato.id === lugarId);
    return !!lugar && ehPrivado(lugar);
  };
  switch (entrada.tipo) {
    case 'lugar':
      return ehPrivado(entrada.evento.lugar);
    case 'item':
      return !!(entrada.evento.nota?.privado || entrada.evento.pagina?.privado);
    case 'fio':
      return privado(entrada.evento.fio.lugarOrigemId) || privado(entrada.evento.fio.lugarDestinoId);
    case 'zona':
      return false;
    case 'removido':
      return (
        entrada.evento.lugarIds.some(privado) ||
        (quadro?.fios ?? []).some(
          (fio) =>
            entrada.evento.fioIds.includes(fio.id) &&
            (privado(fio.lugarOrigemId) || privado(fio.lugarDestinoId)),
        )
      );
  }
}

function entre(titulo: string | undefined, semTitulo = 'um item'): string {
  return titulo ? `“${titulo}”` : semTitulo;
}

function texto(acao: QuadroAcaoDto, entrada: EventoComAcao, titulos: TitulosDoQuadro): string | null {
  const { tipo } = acao;
  switch (entrada.tipo) {
    case 'lugar': {
      const nome = entre(tituloDoLugar(entrada.evento.lugar));
      if (tipo === QuadroAcaoEnum.CRIOU) return `criou ${nome}`;
      if (tipo === QuadroAcaoEnum.PRENDEU) return `prendeu ${nome}`;
      if (tipo === QuadroAcaoEnum.MOVEU) return `moveu ${nome}`;
      if (tipo === QuadroAcaoEnum.DATOU) return `mudou o "Quando" de ${nome}`;
      return `mudou a categoria de ${nome}`;
    }
    case 'item':
      return `editou ${entre(entrada.evento.nota?.titulo ?? entrada.evento.pagina?.titulo)}`;
    case 'fio': {
      const { lugarOrigemId, lugarDestinoId } = entrada.evento.fio;
      if (tipo !== QuadroAcaoEnum.LIGOU) return 'alterou um fio';
      return `ligou ${entre(titulos.get(`lugar:${lugarOrigemId}`))} a ${entre(titulos.get(`lugar:${lugarDestinoId}`))}`;
    }
    case 'zona': {
      const nome = entre(entrada.evento.zona.nome);
      if (tipo === QuadroAcaoEnum.CRIOU) return `criou a zona ${nome}`;
      if (tipo === QuadroAcaoEnum.MOVEU) return `moveu a zona ${nome}`;
      return `renomeou a zona ${nome}`;
    }
    case 'removido': {
      if (tipo === QuadroAcaoEnum.CORTOU) return 'cortou um fio';
      const [lugarId] = entrada.evento.lugarIds;
      if (lugarId !== undefined) return `tirou ${entre(titulos.get(`lugar:${lugarId}`))} do quadro`;
      const [zonaId] = entrada.evento.zonaIds;
      return zonaId === undefined
        ? null
        : `excluiu a zona ${entre(titulos.get(`zona:${zonaId}`), 'sem nome')}`;
    }
  }
}

/** `null` quando o evento não é de uma ação de alguém (privacidade, Biblioteca, Caderno). */
export function descreverAcao(
  entrada: EventoComAcao,
  titulos: TitulosDoQuadro,
): UltimaAcaoNoQuadro | null {
  const { acao } = entrada.evento;
  if (!acao) return null;
  const descricao = texto(acao, entrada, titulos);
  return descricao ? { usuarioId: acao.usuarioId, texto: descricao } : null;
}
