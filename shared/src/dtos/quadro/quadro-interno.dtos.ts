import type {
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '../../enums';
import type {
  QuadroAncoraPontoDto,
  QuadroAncoraTrechoDto,
  QuadroDocumentoDto,
  QuadroNotaDto,
  QuadroPaginaDto,
  QuadroQuandoDto,
} from './quadro.dtos';

/** DTOs entre a service e o repository do quadro, e entre a service e o gateway. */

/** Recorte de um quadro de uma campanha. */
export interface QuadroInternoListarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
}

/**
 * Lugar como sai do banco: o `QuadroLugarDto` mais a campanha, o quadro, o id do item e
 * `privadoAutorId` — o autor, quando o item é "Só eu vejo" naquele quadro, senão `null`.
 */
export interface QuadroLugarInternoRecuperadoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura: number;
  readonly rotacao: number;
  readonly categoriaId: number | null;
  readonly dosJogadores: boolean;
  readonly createdDate: string;
  readonly presoPorNome: string | null;
  readonly presoPeloMestre: boolean;
  readonly quando: QuadroQuandoDto | null;
  readonly linhaZonaId: number | null;
  readonly nota: QuadroNotaDto | null;
  readonly documento: QuadroDocumentoDto | null;
  readonly pagina: QuadroPaginaDto | null;
  readonly privadoAutorId: number | null;
}

/** Entrada da busca do lugar ativo de um item num quadro. */
export interface QuadroLugarInternoPorItemRecuperarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
}

/** Entrada da listagem dos lugares de um item nos dois quadros, mesmo com o item já excluído. */
export interface QuadroItemInternoListarDto {
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
}

/** Entrada da inserção de um lugar. */
export interface QuadroLugarInternoCriarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura: number;
  readonly rotacao: number;
  readonly categoriaId: number | null;
  /** Quem está prendendo. */
  readonly usuarioAutorId: number;
}

/** Entrada da gravação do "Quando" de um lugar, já em minutos do dia. */
export interface QuadroLugarInternoQuandoAlterarDto {
  readonly id: number;
  readonly quandoAno: number | null;
  readonly quandoMes: number | null;
  readonly quandoDia: number | null;
  readonly quandoMinuto: number | null;
  readonly linhaZonaId: number | null;
}

/** Nota como sai do banco, com a campanha. */
export interface QuadroNotaInternoRecuperadaDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly quadroOrigem: TipoQuadroEnum;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly usuarioAutorId: number;
  readonly autorNome: string;
  readonly privado: boolean;
  readonly createdDate: string;
  readonly updatedDate: string;
}

/** Entrada da inserção de nota. */
export interface QuadroNotaInternoCriarDto {
  readonly campanhaId: number;
  readonly quadroOrigem: TipoQuadroEnum;
  readonly usuarioAutorId: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly privado: boolean;
}

/** Fio como sai do banco, com quem pode ver cada ponta. */
export interface QuadroFioInternoRecuperadoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly lugarOrigemId: number;
  readonly lugarDestinoId: number;
  readonly rotulo: string | null;
  readonly duvida: boolean;
  readonly ancoraOrigem: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
  /** Autor da ponta privada, ou `null` quando a ponta é compartilhada. */
  readonly origemPrivadoAutorId: number | null;
  readonly destinoPrivadoAutorId: number | null;
  /** A ponta é um documento ocultado no quadro dos jogadores: o fio não aparece para ninguém lá. */
  readonly origemOculta: boolean;
  readonly destinoOculta: boolean;
}

/** Entrada da gravação de uma nota: `privado` só vale se quem edita for o autor. */
export interface QuadroNotaInternoAlterarDto {
  readonly id: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly privado: boolean;
  readonly usuarioEditorId: number;
}

/** Entrada da inserção de fio. */
export interface QuadroFioInternoCriarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly lugarOrigemId: number;
  readonly lugarDestinoId: number;
  readonly rotulo: string | null;
  readonly duvida: boolean;
  readonly ancoraOrigem: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
}

/** Entrada da gravação de um fio; âncora `null` mantém a atual. */
export interface QuadroFioInternoAlterarDto {
  readonly id: number;
  readonly rotulo: string | null;
  readonly duvida: boolean;
  readonly ancoraOrigem: QuadroAncoraPontoDto | null;
}

/** Entrada da troca da âncora de origem de um fio. */
export interface QuadroFioAncoraInternoAlterarDto {
  readonly id: number;
  readonly ancoraOrigem: QuadroAncoraTrechoDto | QuadroAncoraPontoDto;
}

/** Zona como sai do banco. */
export interface QuadroZonaInternoRecuperadaDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly tipo: TipoQuadroZonaEnum;
  readonly nome: string;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura: number | null;
}

/** Entrada da inserção de zona. */
export interface QuadroZonaInternoCriarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly tipo: TipoQuadroZonaEnum;
  readonly nome: string;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura: number | null;
}

/** Categoria como sai do banco. */
export interface QuadroCategoriaInternoRecuperadaDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly nome: string;
  readonly cor: TipoQuadroCategoriaCorEnum;
  readonly ordem: number;
}

/** Entrada da inserção de categoria. */
export interface QuadroCategoriaInternoCriarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly nome: string;
  readonly cor: TipoQuadroCategoriaCorEnum;
}

/**
 * Quem recebe um evento do quadro. `MESTRE`: só o mestre. `JOGADORES`: jogadores, espectadores e o
 * mestre. `PRIVADO`: o mestre e as conexões do autor. `JOGADORES_EXCETO_AUTOR`: jogadores e
 * espectadores sem o mestre nem o autor — quem acabou de perder um item que virou privado.
 * `USUARIO`: só as conexões de um jogador, sem o mestre.
 */
export type QuadroAudienciaInternoDto =
  | { readonly alvo: 'MESTRE' }
  | { readonly alvo: 'JOGADORES' }
  | { readonly alvo: 'PRIVADO'; readonly usuarioAutorId: number }
  | { readonly alvo: 'JOGADORES_EXCETO_AUTOR'; readonly usuarioAutorId: number }
  | { readonly alvo: 'USUARIO'; readonly usuarioId: number };

/** Nomes dos eventos do quadro. */
export type QuadroEventoNomeInternoDto =
  | 'quadro:lugar-alterado'
  | 'quadro:item-alterado'
  | 'quadro:fio-alterado'
  | 'quadro:zona-alterada'
  | 'quadro:categoria-alterada'
  | 'quadro:removido';

/** Página como o quadro a lê, com a campanha e o quadro onde ela mora. */
export interface QuadroPaginaInternoRecuperadaDto {
  readonly id: number;
  readonly campanhaId: number;
  /** Privada de quem é mestre mora no quadro do mestre; as demais, no dos jogadores. */
  readonly quadroOrigem: TipoQuadroEnum;
  readonly tipo: TipoPaginaCadernoEnum;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly usuarioAutorId: number | null;
  readonly autorNome: string | null;
  readonly privado: boolean;
  readonly createdDate: string;
  readonly updatedDate: string;
}

/** Entrada interna da leitura de uma página pelo quadro. */
export interface QuadroPaginaInternoRecuperarDto {
  readonly id: number;
}
