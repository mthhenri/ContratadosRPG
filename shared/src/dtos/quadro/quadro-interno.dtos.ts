import type {
  QuadroRecursoContadoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '../../enums';
import type {
  QuadroAcaoDto,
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

/** Um lugar pelo id. */
export interface QuadroLugarRecuperarDto {
  readonly id: number;
}

/** Uma nota pelo id. */
export interface QuadroNotaRecuperarDto {
  readonly id: number;
}

/** Um fio pelo id. */
export interface QuadroFioRecuperarDto {
  readonly id: number;
}

/** Os fios que tocam um lugar. */
export interface QuadroLugarFiosListarDto {
  readonly lugarId: number;
}

/** Exclusão lógica dos fios que tocam um lugar. */
export interface QuadroLugarFiosExcluirDto {
  readonly lugarId: number;
}

/** Uma zona pelo id. */
export interface QuadroZonaRecuperarDto {
  readonly id: number;
}

/** Uma categoria pelo id. */
export interface QuadroCategoriaRecuperarDto {
  readonly id: number;
}

/** Trava de um quadro até o fim da transação. */
export interface QuadroTravarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
}

/** Quantos registros ativos de um recurso o quadro tem. */
export interface QuadroRecursoContarDto {
  readonly recurso: QuadroRecursoContadoEnum;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
}

/** Documento ocultado: os lugares dele saem do quadro dos jogadores. */
export interface QuadroDocumentoOcultarDto {
  readonly documentoId: number;
}

/** Documento revelado de novo: os lugares dele voltam. */
export interface QuadroDocumentoReveladoAnunciarDto {
  readonly documentoId: number;
}

/** Página criada fora do quadro, a prender na zona "Do Caderno". */
export interface QuadroPaginaNovaPrenderDto {
  readonly paginaId: number;
  readonly usuarioId: number;
}

/** A página já lida, pronta para ganhar o lugar. */
export interface QuadroPaginaNovaGravarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly paginaId: number;
  readonly privado: boolean;
  readonly usuarioId: number;
}

/** O que a página nova criou; `null` quando não foi preciso. */
export interface QuadroPaginaNovaGravadaDto {
  readonly zonaId: number | null;
  readonly lugarId: number | null;
}

/** Página cujo conteúdo ou visibilidade mudou. */
export interface QuadroPaginaAnunciarDto {
  readonly paginaId: number;
}

/** Página do esquadrão que virou "Só eu vejo". */
export interface QuadroPaginaPrivarDto {
  readonly paginaId: number;
  readonly autorId: number;
}

/** Citações a apagar antes de a página privada passar ao esquadrão. */
export interface QuadroPaginaCitacoesLimparDto {
  readonly paginaId: number;
  readonly conteudoMarkdown: string;
}

/** Página privada que passou ao esquadrão. */
export interface QuadroPaginaCompartilharDto {
  readonly paginaId: number;
}

/** Os lugares de uma página, nos dois quadros. */
export interface QuadroPaginaLugaresListarDto {
  readonly paginaId: number;
}

/** Os lugares de um documento no quadro dos jogadores. */
export interface QuadroDocumentoLugaresListarDto {
  readonly documentoId: number;
}

/** Item que virou "Só eu vejo": os demais perdem o lugar. */
export interface QuadroItemPrivadoAvisarDto {
  readonly campanhaId: number;
  readonly autorId: number;
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
  readonly notaIds?: readonly number[];
  readonly paginaIds?: readonly number[];
}

/** Lugares cujos fios vão junto. */
export interface QuadroLugaresRecolherDto {
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
}

/** O que sai de um quadro, antes de ser agrupado por quem recebe. */
export interface QuadroRemovidosDto {
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
  readonly fios: readonly QuadroFioInternoRecuperadoDto[];
}

/** O que foi lido de um item antes de ele ser excluído. */
export interface QuadroRemocaoPreparadaDto {
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
  readonly fios: readonly QuadroFioInternoRecuperadoDto[];
  readonly pagina: QuadroPaginaInternoRecuperadaDto | null;
}

/** Aviso do que saiu; `recemOcultados` são os lugares que acabaram de ser ocultados. */
export interface QuadroRemovidosEmitirDto {
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
  readonly fios: readonly QuadroFioInternoRecuperadoDto[];
  readonly recemOcultados?: ReadonlySet<number>;
  readonly acao?: QuadroAcaoDto;
}

/** Um grupo de ids removidos: mesma campanha, quadro e audiência. */
export interface QuadroRemovidosGrupoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly audiencia: QuadroAudienciaInternoDto;
  readonly lugarIds: number[];
  readonly fioIds: number[];
}

/** Onde um id removido se agrupa. */
export interface QuadroRemovidosGrupoRecuperarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly audiencia: QuadroAudienciaInternoDto;
}

/** Aviso de um lugar criado ou alterado. */
export interface QuadroLugarEmitirDto {
  readonly lugar: QuadroLugarInternoRecuperadoDto;
  readonly acao?: QuadroAcaoDto;
}

/** Aviso de um fio criado ou alterado. */
export interface QuadroFioEmitirDto {
  readonly fio: QuadroFioInternoRecuperadoDto;
  readonly acao?: QuadroAcaoDto;
}

/** Os fios visíveis de um lugar, a avisar. */
export interface QuadroLugarFiosEmitirDto {
  readonly lugarId: number;
}

/** Aviso de uma nota num quadro. */
export interface QuadroNotaEmitirDto {
  readonly nota: QuadroNotaInternoRecuperadaDto;
  readonly quadro: TipoQuadroEnum;
  readonly acao?: QuadroAcaoDto;
}

/** Aviso de uma página no quadro onde mora. */
export interface QuadroPaginaEmitirDto {
  readonly pagina: QuadroPaginaInternoRecuperadaDto;
}

/** Aviso de uma zona criada ou alterada. */
export interface QuadroZonaEmitirDto {
  readonly zona: QuadroZonaInternoRecuperadaDto;
  readonly acao?: QuadroAcaoDto;
}

/** Aviso de uma categoria criada ou alterada. */
export interface QuadroCategoriaEmitirDto {
  readonly categoria: QuadroCategoriaInternoRecuperadaDto;
}

/** `quadro:removido`, só com ids. Sem `audiencia`, é a do quadro inteiro. */
export interface QuadroRemocaoEmitirDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly lugarIds?: readonly number[];
  readonly fioIds?: readonly number[];
  readonly zonaIds?: readonly number[];
  readonly categoriaIds?: readonly number[];
  readonly notaIds?: readonly number[];
  readonly paginaIds?: readonly number[];
  readonly audiencia?: QuadroAudienciaInternoDto;
  readonly acao?: QuadroAcaoDto;
}

/** A campanha cujo quadro se pede. */
export interface QuadroContextoResolverDto {
  readonly campanhaId: number;
}

/** Quem pede, em que quadro escreve e se escreve. */
export interface QuadroContextoDto {
  readonly campanhaId: number;
  readonly usuarioId: number;
  readonly papel: TipoCampanhaMembroPapelEnum;
  readonly quadroProprio: TipoQuadroEnum;
  readonly escreve: boolean;
}

/** O quadro a montar, para quem o lê. */
export interface QuadroMontarDto {
  readonly contexto: QuadroContextoDto;
  readonly quadro: TipoQuadroEnum;
}

/** O quadro em que se quer escrever. */
export interface QuadroEscritaExigirDto {
  readonly contexto: QuadroContextoDto;
  readonly quadro: TipoQuadroEnum;
}

/** Uma zona ou categoria que se quer alterar. */
export interface QuadroRecursoValidarDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly nome: string;
}

/** O recurso que se quer criar num quadro. */
export interface QuadroLimiteValidarDto {
  readonly recurso: QuadroRecursoContadoEnum;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
}

/** Um id como chegou. */
export interface QuadroIdValidarDto {
  readonly id: unknown;
}

/** Um texto curto como chegou. */
export interface QuadroTextoValidarDto {
  readonly texto: unknown;
  readonly maximo: number;
  readonly campo: string;
}

/** O texto da nota como chegou. */
export interface QuadroNotaConteudoValidarDto {
  readonly conteudoMarkdown: unknown;
}

/** O "Só eu vejo" como chegou. */
export interface QuadroNotaPrivadoValidarDto {
  readonly privado: unknown;
  readonly quadro: TipoQuadroEnum;
}

/** Uma posição como chegou. */
export interface QuadroPosicaoValidarDto {
  readonly posicaoX: unknown;
  readonly posicaoY: unknown;
}

/** Um dos eixos de uma posição, como chegou. */
export interface QuadroCoordenadaValidarDto {
  readonly valor: unknown;
}

/** Um ponto do quadro. */
export interface QuadroPosicaoDto {
  readonly posicaoX: number;
  readonly posicaoY: number;
}

/** Uma rotação como chegou. */
export interface QuadroRotacaoValidarDto {
  readonly rotacao: unknown;
}

/** O rótulo de um fio como chegou. */
export interface QuadroRotuloValidarDto {
  readonly rotulo: unknown;
}

/** A largura de uma zona como chegou. */
export interface QuadroZonaLarguraValidarDto {
  readonly largura: unknown;
}

/** A cor de uma categoria como chegou. */
export interface QuadroCorValidarDto {
  readonly cor: unknown;
}

/** A categoria pedida para um lugar de um quadro. */
export interface QuadroCategoriaLugarValidarDto {
  readonly categoriaId?: number | null;
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
}

/** A linha do tempo pedida para um lugar. */
export interface QuadroLinhaLugarValidarDto {
  readonly linhaZonaId?: number | null;
  readonly lugar: QuadroLugarInternoRecuperadoDto;
}

/** O item que se quer prender no quadro. */
export interface QuadroItemValidarDto {
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
  readonly contexto: QuadroContextoDto;
}

/** De onde o fio quer sair. */
export interface QuadroAncoraOrigemValidarDto {
  readonly ancora?: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
  readonly origem: QuadroLugarInternoRecuperadoDto;
}

/** Um ponto numa foto, como chegou. */
export interface QuadroPontoValidarDto {
  readonly ancora: QuadroAncoraPontoDto;
}

/** O ponto remarcado de um fio que já existe. */
export interface QuadroPontoNovoValidarDto {
  readonly ancora: QuadroAncoraPontoDto;
  readonly fio: QuadroFioInternoRecuperadoDto;
}

/** Um lugar que quem pede precisa poder ver. */
export interface QuadroLugarVisivelRecuperarDto {
  readonly id: number;
}

/** Um lugar que quem pede precisa poder alterar. */
export interface QuadroLugarEdicaoRecuperarDto {
  readonly id: number;
}

/** O lugar e quem o pediu. */
export interface QuadroLugarComContextoDto {
  readonly lugar: QuadroLugarInternoRecuperadoDto;
  readonly contexto: QuadroContextoDto;
}

/** Uma ponta de fio na campanha de quem pede. */
export interface QuadroPontaRecuperarDto {
  readonly lugarId: number;
  readonly contexto: QuadroContextoDto;
}

/** Um fio que quem pede precisa poder alterar. */
export interface QuadroFioEdicaoRecuperarDto {
  readonly id: number;
}

/** Uma nota que quem pede precisa poder alterar. */
export interface QuadroNotaEdicaoRecuperarDto {
  readonly id: number;
}

/** A nota e quem a pediu. */
export interface QuadroNotaComContextoDto {
  readonly nota: QuadroNotaInternoRecuperadaDto;
  readonly contexto: QuadroContextoDto;
}

/** Uma zona que quem pede precisa poder alterar. */
export interface QuadroZonaEdicaoRecuperarDto {
  readonly id: number;
}

/** Uma categoria que quem pede precisa poder alterar. */
export interface QuadroCategoriaEdicaoRecuperarDto {
  readonly id: number;
}

/** O lugar que vai como resposta a quem pediu. */
export interface QuadroLugarResponderDto {
  readonly contexto: QuadroContextoDto;
  readonly lugar: QuadroLugarInternoRecuperadoDto;
}

/** A nota antes e depois de alterada. */
export interface QuadroNotaPropagarDto {
  readonly anterior: QuadroNotaInternoRecuperadaDto;
  readonly atual: QuadroNotaInternoRecuperadaDto;
  readonly acao: QuadroAcaoDto;
}

/** A nota nova e o lugar em que ela nasce. */
export interface QuadroNotaGravarDto {
  readonly nota: QuadroNotaInternoCriarDto;
  readonly posicao: QuadroPosicaoDto;
  readonly rotacao: number;
  readonly categoriaId: number | null;
}

/** O "Quando" e, se o lugar também mudou, a posição. */
export interface QuadroQuandoGravarDto {
  readonly quando: QuadroLugarInternoQuandoAlterarDto;
  readonly posicao: QuadroPosicaoDto | null;
}

/** A data do "Quando" nas colunas do lugar. */
export interface QuadroPartesDataDto {
  readonly quandoAno: number | null;
  readonly quandoMes: number | null;
  readonly quandoDia: number | null;
}

/** O documento revelado que vai para o quadro dos jogadores. */
export interface QuadroLugarReveladoGravarDto {
  readonly campanhaId: number;
  readonly documentoId: number;
  readonly tipoDocumento: TipoDocumentoEnum;
  readonly usuarioId: number;
}

/** O que já havia ou o que foi criado ao revelar no quadro. */
export interface QuadroLugarReveladoGravadoDto {
  readonly existenteId: number | null;
  readonly zonaId: number | null;
  readonly lugarId: number | null;
}

/** Onde cai o que o mestre revela. */
export interface QuadroPosicaoMestreEscolherDto {
  readonly campanhaId: number;
}

/** A posição escolhida e a zona criada para ela, se houve. */
export interface QuadroPosicaoMestreDto {
  readonly posicao: QuadroPosicaoDto;
  readonly zonaId: number | null;
}
