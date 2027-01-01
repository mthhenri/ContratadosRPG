import type { BuscaCampanhaFonteEnum, TipoCampanhaMembroPapelEnum, TipoPaginaCadernoEnum } from '../../enums';

/** Entrada interna para criar uma página colaborativa sem autor individual. */
export interface PaginaCadernoEsquadraoInternoCriarDto {
  readonly campanhaId: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly estadoColaborativo: Uint8Array;
}

/** Entrada interna de atualização CRDT e de sua projeção pesquisável. */
export interface PaginaCadernoEsquadraoInternoAlterarDto {
  readonly id: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly estadoColaborativo: Uint8Array;
}

/** Entrada interna da criação após autoria e campanha serem resolvidas pela service. */
export interface PaginaCadernoInternoCriarDto {
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
}

/** Entrada interna da listagem por campanha e autor. */
export interface PaginaCadernoInternoListarDto {
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
}

/** Entrada interna da listagem do caderno de um membro-alvo. */
export interface PaginaCadernoMembroInternoListarDto {
  readonly campanhaId: number;
  readonly usuarioAutorId: number;
}

/** Entrada interna da alteração com concorrência otimista. */
export interface PaginaCadernoInternoAlterarDto {
  readonly id: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly updatedDate: string;
}

/** Entrada interna de privar uma página do esquadrão: quem converte vira o autor. */
export interface PaginaCadernoInternoPrivarDto {
  readonly id: number;
  readonly usuarioAutorId: number;
}

/** Entrada interna de compartilhar uma página privada com o esquadrão. */
export interface PaginaCadernoInternoCompartilharDto {
  readonly id: number;
  readonly estadoColaborativo: Uint8Array;
  /** Versão de que o estado foi montado. */
  readonly updatedDate: string;
}

/** Forma persistida da página; `somenteLeitura` é acrescentado pela service. */
export interface PaginaCadernoInternoRecuperadaDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly usuarioAutorId: number | null;
  readonly autorNome: string | null;
  readonly tipo: TipoPaginaCadernoEnum;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly estadoColaborativo: Uint8Array | null;
  readonly createdDate: string;
  readonly updatedDate: string;
}

/** Consulta interna após papel, fontes e paginação serem validados pela service. */
export interface BuscaCampanhaInternoDto {
  readonly campanhaId: number;
  readonly usuarioAtivoId: number;
  readonly termo: string;
  readonly fontes: readonly BuscaCampanhaFonteEnum[];
  readonly pagina: number;
  readonly limite: number;
}

/** O "+ Página" do quadro: a página nasce sem lugar; `compartilhada` a faz do esquadrão. */
export interface PaginaCadernoSemLugarCriarDto {
  readonly campanhaId: number;
  readonly titulo: string;
  readonly compartilhada: boolean;
}

/** Entrada da recuperação de uma página do esquadrão. */
export interface PaginaCadernoEsquadraoRecuperarDto {
  readonly id: number;
}

/** Título e texto como chegaram. */
export interface PaginaCadernoConteudoValidarDto {
  readonly titulo: string;
  readonly conteudoMarkdown: string;
}

/** Título e texto prontos para gravar. */
export interface PaginaCadernoConteudoValidadoDto {
  readonly titulo: string;
  readonly conteudoMarkdown: string;
}

/** A versão que o cliente diz ter editado. */
export interface PaginaCadernoVersaoValidarDto {
  readonly updatedDate?: string | null;
}

/** O papel de quem busca, que decide as fontes liberadas. */
export interface BuscaCampanhaFontesListarDto {
  readonly papel: TipoCampanhaMembroPapelEnum;
}

/** O que monta o documento colaborativo de uma privada que vai ao esquadrão. */
export interface PaginaCadernoEstadoMontarDto {
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly estado?: string | null;
}

/** Uma atualização colaborativa em base64. */
export interface PaginaCadernoAtualizacaoDecodificarDto {
  readonly atualizacao: string;
}

/** O autor gravado, para conferir contra quem pede. */
export interface PaginaCadernoAutoriaValidarDto {
  readonly usuarioAutorId: number | null;
}

/** A página gravada e se quem a recebe só a lê. */
export interface PaginaCadernoMapearDto {
  readonly pagina: PaginaCadernoInternoRecuperadaDto;
  readonly somenteLeitura: boolean;
}

/** O que é preciso para uma privada passar ao esquadrão. */
export interface PaginaCadernoCompartilharDto {
  readonly id: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly estado?: string | null;
  readonly updatedDate?: string | null;
}

/** O compartilhamento já conferido, pronto para gravar. */
export interface PaginaCadernoCompartilhamentoGravarDto {
  readonly id: number;
  readonly conteudoMarkdown: string;
  readonly updatedDate: string;
  readonly estadoColaborativo: Uint8Array;
}
