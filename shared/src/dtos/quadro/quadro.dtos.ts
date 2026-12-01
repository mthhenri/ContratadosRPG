import type {
  QuadroAcaoEnum,
  QuadroAncoraTipoEnum,
  TipoDocumentoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '../../enums';

/**
 * DTOs do quadro de investigação. O **item** (nota, documento ou página) existe uma vez só; o
 * **lugar** é a presença dele num quadro; o **fio** liga dois lugares do mesmo quadro. Nada aqui
 * escolhe o quadro: o cargo do usuário na campanha o faz. Limites em
 * `validators/quadro.validators.ts`.
 *
 * Os value objects não carregam campo que dependa de quem lê (como "posso editar"), porque o mesmo
 * objeto viaja no `GET` e nos eventos, que são um só para a sala inteira.
 */

/** Ponta de fio num trecho de página. Como achá-lo: `validators/quadro.trecho.ts`. */
export interface QuadroAncoraTrechoDto {
  readonly tipo: QuadroAncoraTipoEnum.TRECHO;
  /** Texto do bloco, sem formatação. Vazio quando foi apagado ao compartilhar a página. */
  readonly citacao: string;
  /** Índice do bloco na hora de ligar. */
  readonly indiceBloco: number;
}

/** Ponta de fio num ponto da foto, de 0 a 1 sobre a imagem (`validators/quadro.ponto.ts`). */
export interface QuadroAncoraPontoDto {
  readonly tipo: QuadroAncoraTipoEnum.PONTO;
  readonly x: number;
  readonly y: number;
  readonly rotulo: string | null;
}

/** Conteúdo de uma nota. `quadroOrigem` é o quadro em que ela nasceu e decide quem a altera. */
export interface QuadroNotaDto {
  readonly id: number;
  readonly quadroOrigem: TipoQuadroEnum;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly usuarioAutorId: number;
  readonly autorNome: string;
  readonly privado: boolean;
  readonly createdDate: string;
  readonly updatedDate: string;
}

/** Resumo de um documento da Biblioteca no papel. O conteúdo é editado só na Biblioteca. */
export interface QuadroDocumentoDto {
  readonly id: number;
  readonly titulo: string;
  readonly tipo: TipoDocumentoEnum;
  /** Começo do texto de um documento `TEXTO`; `null` na imagem. */
  readonly trecho: string | null;
  readonly imagemUrl: string | null;
  readonly revelado: boolean;
}

/** Página do Caderno presa no quadro. `usuarioAutorId` é `null` na página do esquadrão. */
export interface QuadroPaginaDto {
  readonly id: number;
  readonly tipo: TipoPaginaCadernoEnum;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly usuarioAutorId: number | null;
  readonly autorNome: string | null;
  readonly privado: boolean;
  readonly createdDate: string;
  readonly updatedDate: string;
}

/**
 * "Quando" aconteceu, no mundo do jogo. A data é `AAAA-MM-DD` ou, sem ano, `--MM-DD`; a hora é
 * `HH:MM`. Pelo menos uma das duas existe.
 */
export interface QuadroQuandoDto {
  readonly data: string | null;
  readonly hora: string | null;
}

/** A presença de um item num quadro. Só o campo do `tipoItem` vem preenchido. */
export interface QuadroLugarDto {
  readonly id: number;
  readonly tipoItem: TipoQuadroItemEnum;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura: number;
  readonly rotacao: number;
  readonly categoriaId: number | null;
  /** Item que nasceu entre os jogadores: no quadro do mestre, é só leitura. */
  readonly dosJogadores: boolean;
  readonly createdDate: string;
  /** Quem prendeu o item neste quadro; `null` no lugar criado antes de isso ser registrado. */
  readonly presoPorNome: string | null;
  /** Documento que o mestre revelou direto no quadro dos jogadores (`quadro-08`). */
  readonly presoPeloMestre: boolean;
  /** A leitura deste quadro sobre o momento do item (`quadro-09`). */
  readonly quando: QuadroQuandoDto | null;
  /** A zona de linha do tempo em que o item está; `null` fora de uma linha. */
  readonly linhaZonaId: number | null;
  readonly nota: QuadroNotaDto | null;
  readonly documento: QuadroDocumentoDto | null;
  readonly pagina: QuadroPaginaDto | null;
}

/** Fio entre dois lugares do mesmo quadro. */
export interface QuadroFioDto {
  readonly id: number;
  readonly lugarOrigemId: number;
  readonly lugarDestinoId: number;
  readonly rotulo: string | null;
  readonly duvida: boolean;
  readonly ancoraOrigem: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
  readonly ancoraDestino: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
}

/** Etiqueta que nomeia uma região do quadro. */
export interface QuadroZonaDto {
  readonly id: number;
  readonly tipo: TipoQuadroZonaEnum;
  readonly nome: string;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura: number | null;
}

/** Categoria de um quadro: nome e cor de papel. */
export interface QuadroCategoriaDto {
  readonly id: number;
  readonly nome: string;
  readonly cor: TipoQuadroCategoriaCorEnum;
  readonly ordem: number;
}

/** Item já presente no quadro do mestre — só o mestre recebe. */
export interface QuadroItemDto {
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
}

/** Entrada da leitura de um quadro — o `campanhaId` vem da rota. */
export interface QuadroRecuperarDto {
  readonly campanhaId: number;
}

/** Entrada da prévia do quadro dos jogadores — `campanhaId` e `usuarioAlvoId` vêm da rota. */
export interface QuadroJogadoresPreviaRecuperarDto {
  readonly campanhaId: number;
  /** O jogador cujo recorte o mestre quer ver. */
  readonly usuarioAlvoId: number;
}

/** O quadro inteiro, já recortado para quem pede. */
export interface QuadroDto {
  readonly campanhaId: number;
  readonly tipo: TipoQuadroEnum;
  /** `false` para o mestre no quadro dos jogadores e para o espectador. */
  readonly editavel: boolean;
  readonly lugares: readonly QuadroLugarDto[];
  readonly fios: readonly QuadroFioDto[];
  readonly zonas: readonly QuadroZonaDto[];
  readonly categorias: readonly QuadroCategoriaDto[];
  /** Notas nascidas neste quadro que não estão presas nele — recuperáveis. */
  readonly notasSoltas: readonly QuadroNotaDto[];
  /** Páginas deste quadro que não estão presas nele — continuam no Caderno. */
  readonly paginasSoltas: readonly QuadroPaginaDto[];
  /** Para o mestre lendo o quadro dos jogadores; vazio para os demais. */
  readonly itensNoQuadroMestre: readonly QuadroItemDto[];
}

/** Entrada da criação de nota: ela nasce presa no quadro de quem cria. */
export interface QuadroNotaCriarDto {
  readonly campanhaId: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  /** "Só eu vejo" — só no quadro dos jogadores. */
  readonly privado: boolean;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly rotacao?: number;
  readonly categoriaId?: number | null;
}

/** Saída da criação de nota — o lugar em que ela nasceu. */
export interface QuadroNotaCriadaDto {
  readonly lugar: QuadroLugarDto;
}

/** Entrada da alteração do conteúdo de uma nota. Vence a última gravação. */
export interface QuadroNotaAlterarDto {
  readonly id: number;
  readonly titulo: string;
  readonly conteudoMarkdown: string;
  readonly privado: boolean;
}

/** Saída da alteração de nota. */
export interface QuadroNotaAlteradaDto {
  readonly nota: QuadroNotaDto;
}

/** Entrada da exclusão lógica de uma nota, com os lugares e fios dela. */
export interface QuadroNotaExcluirDto {
  readonly id: number;
}

/**
 * Entrada de "+ Página": ela nasce presa no ponto informado. No quadro dos jogadores é compartilhada
 * (do esquadrão); no do mestre, privada dele.
 */
export interface QuadroPaginaCriarDto {
  readonly campanhaId: number;
  readonly titulo: string;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly categoriaId?: number | null;
}

/** Saída de "+ Página" — o lugar em que ela nasceu. */
export interface QuadroPaginaCriadaDto {
  readonly lugar: QuadroLugarDto;
}

/** Entrada de "prender no quadro" um item que já existe. Idempotente. */
export interface QuadroLugarCriarDto {
  readonly campanhaId: number;
  readonly tipoItem: TipoQuadroItemEnum;
  readonly itemId: number;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly rotacao?: number;
  readonly categoriaId?: number | null;
}

/** Saída de "prender no quadro" — o lugar, novo ou já existente. */
export interface QuadroLugarCriadoDto {
  readonly lugar: QuadroLugarDto;
}

/**
 * Entrada de "Revelar no quadro" (`quadro-08`), só do mestre: revela o documento, se preciso, e o
 * prende no quadro dos jogadores. Idempotente.
 */
export interface QuadroDocumentoRevelarDto {
  readonly documentoId: number;
}

/** Saída de "Revelar no quadro" — o lugar no quadro dos jogadores, novo ou já existente. */
export interface QuadroDocumentoReveladoDto {
  readonly lugar: QuadroLugarDto;
}

/** Entrada de "mover" — grava uma vez, ao soltar. */
export interface QuadroLugarPosicaoAlterarDto {
  readonly id: number;
  readonly posicaoX: number;
  readonly posicaoY: number;
}

/** Saída de "mover". */
export interface QuadroLugarPosicaoAlteradaDto {
  readonly lugar: QuadroLugarDto;
}

/**
 * Entrada de "Quando" e da linha do tempo: grava a hora do lugar e se ele está numa faixa. Estar
 * numa linha exige um "Quando"; sair dela o mantém. A posição vem quando o item é solto fora.
 */
export interface QuadroLugarQuandoAlterarDto {
  readonly id: number;
  readonly quando: QuadroQuandoDto | null;
  readonly linhaZonaId: number | null;
  readonly posicaoX?: number;
  readonly posicaoY?: number;
}

/** Saída de "Quando". */
export interface QuadroLugarQuandoAlteradoDto {
  readonly lugar: QuadroLugarDto;
}

/** Entrada da categorização de um lugar; `null` tira a categoria. */
export interface QuadroLugarCategoriaAlterarDto {
  readonly id: number;
  readonly categoriaId: number | null;
}

/** Saída da categorização. */
export interface QuadroLugarCategoriaAlteradaDto {
  readonly lugar: QuadroLugarDto;
}

/** Entrada de "tirar do quadro": apaga o lugar e os fios dele, nunca o item. */
export interface QuadroLugarRemoverDto {
  readonly id: number;
}

/** Entrada de "levar para o meu quadro" — o `id` é o lugar no quadro dos jogadores. */
export interface QuadroLugarMestreCriarDto {
  readonly id: number;
  readonly posicaoX: number;
  readonly posicaoY: number;
}

/** Saída de "levar para o meu quadro" — o lugar no quadro do mestre, novo ou já existente. */
export interface QuadroLugarMestreCriadoDto {
  readonly lugar: QuadroLugarDto;
}

/** Entrada da criação de fio. */
export interface QuadroFioCriarDto {
  readonly campanhaId: number;
  readonly lugarOrigemId: number;
  readonly lugarDestinoId: number;
  readonly rotulo?: string | null;
  readonly duvida?: boolean;
  /** De onde o fio sai: um trecho, se a origem é uma página; um ponto, se é uma foto. */
  readonly ancoraOrigem?: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
}

/** Saída da criação de fio. */
export interface QuadroFioCriadoDto {
  readonly fio: QuadroFioDto;
}

/** Entrada da alteração do rótulo, da marca "em dúvida" e do ponto na foto. */
export interface QuadroFioAlterarDto {
  readonly id: number;
  readonly rotulo: string | null;
  readonly duvida: boolean;
  /** Ponto novo de um fio que já sai de um ponto; ausente, o atual fica. */
  readonly ancoraOrigem?: QuadroAncoraPontoDto;
}

/** Saída da alteração de fio. */
export interface QuadroFioAlteradoDto {
  readonly fio: QuadroFioDto;
}

/** Entrada de "cortar o fio". */
export interface QuadroFioExcluirDto {
  readonly id: number;
}

/** Entrada da criação de zona. */
export interface QuadroZonaCriarDto {
  readonly campanhaId: number;
  readonly tipo: TipoQuadroZonaEnum;
  readonly nome: string;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura?: number | null;
}

/** Saída da criação de zona. */
export interface QuadroZonaCriadaDto {
  readonly zona: QuadroZonaDto;
}

/** Entrada da alteração de zona: renomear, arrastar ou redimensionar. */
export interface QuadroZonaAlterarDto {
  readonly id: number;
  readonly nome: string;
  readonly posicaoX: number;
  readonly posicaoY: number;
  readonly largura?: number | null;
}

/** Saída da alteração de zona. */
export interface QuadroZonaAlteradaDto {
  readonly zona: QuadroZonaDto;
}

/** Entrada da exclusão de zona. */
export interface QuadroZonaExcluirDto {
  readonly id: number;
}

/** Entrada da criação de categoria. */
export interface QuadroCategoriaCriarDto {
  readonly campanhaId: number;
  readonly nome: string;
  readonly cor: TipoQuadroCategoriaCorEnum;
}

/** Saída da criação de categoria. */
export interface QuadroCategoriaCriadaDto {
  readonly categoria: QuadroCategoriaDto;
}

/** Entrada da alteração de categoria. */
export interface QuadroCategoriaAlterarDto {
  readonly id: number;
  readonly nome: string;
  readonly cor: TipoQuadroCategoriaCorEnum;
}

/** Saída da alteração de categoria. */
export interface QuadroCategoriaAlteradaDto {
  readonly categoria: QuadroCategoriaDto;
}

/** Entrada da exclusão de categoria; os lugares dela ficam sem categoria. */
export interface QuadroCategoriaExcluirDto {
  readonly id: number;
}

/** Evento `quadro:lugar-alterado` — lugar novo, movido, categorizado ou de volta à vista. */
export interface QuadroLugarEventoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly lugar: QuadroLugarDto;
  /** Quem fez, quando o evento vem de uma ação de alguém no quadro. */
  readonly acao?: QuadroAcaoDto;
}

/**
 * Evento `quadro:item-alterado` — o conteúdo mudou; vale para o lugar e para os itens soltos. Só um
 * entre `nota` e `pagina` vem preenchido.
 */
export interface QuadroItemEventoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly nota: QuadroNotaDto | null;
  readonly pagina: QuadroPaginaDto | null;
  /** Quem fez, quando o evento vem de uma ação de alguém no quadro. */
  readonly acao?: QuadroAcaoDto;
}

/** Evento `quadro:fio-alterado`. */
export interface QuadroFioEventoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly fio: QuadroFioDto;
  /** Quem fez, quando o evento vem de uma ação de alguém no quadro. */
  readonly acao?: QuadroAcaoDto;
}

/** Evento `quadro:zona-alterada`. */
export interface QuadroZonaEventoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly zona: QuadroZonaDto;
  /** Quem fez, quando o evento vem de uma ação de alguém no quadro. */
  readonly acao?: QuadroAcaoDto;
}

/** Evento `quadro:categoria-alterada`. */
export interface QuadroCategoriaEventoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly categoria: QuadroCategoriaDto;
}

/** Evento `quadro:removido` — só ids, nunca título nem conteúdo. */
export interface QuadroRemocaoEventoDto {
  readonly campanhaId: number;
  readonly quadro: TipoQuadroEnum;
  readonly lugarIds: readonly number[];
  readonly fioIds: readonly number[];
  readonly zonaIds: readonly number[];
  readonly categoriaIds: readonly number[];
  /** Notas que deixaram de existir (ou de ser visíveis a quem recebe). */
  readonly notaIds: readonly number[];
  /** Páginas que deixaram de existir (ou de ser visíveis a quem recebe). */
  readonly paginaIds: readonly number[];
  /** Quem fez, quando o evento vem de uma ação de alguém no quadro. */
  readonly acao?: QuadroAcaoDto;
}

/** Quem fez o quê, junto do evento de gravação. */
export interface QuadroAcaoDto {
  readonly usuarioId: number;
  readonly tipo: QuadroAcaoEnum;
}

/** Posição em coordenadas do quadro. */
export interface QuadroPresencaPontoDto {
  readonly x: number;
  readonly y: number;
}

/** O que a mão segura e onde ele está durante o arrasto. */
export interface QuadroPresencaSeguraDto {
  readonly tipo: 'lugar' | 'zona';
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/** Fio sendo puxado: de que lugar e, numa página, de que bloco. A ponta é a mão. */
export interface QuadroPresencaFioDto {
  readonly origemId: number;
  readonly bloco: number | null;
}

/**
 * Presença ao vivo no quadro (`quadro-06`): efêmera, nunca gravada. O servidor só a retransmite;
 * quem recebe confere o formato (`validators/quadro.presenca.ts`).
 */
export interface QuadroPresencaDto {
  readonly quadro: TipoQuadroEnum;
  /** Cor da pessoa, a mesma da presença do Caderno. */
  readonly cor: string;
  readonly mao: QuadroPresencaPontoDto | null;
  readonly segura: QuadroPresencaSeguraDto | null;
  readonly fio: QuadroPresencaFioDto | null;
}

/** Entrada do canal de presença; `presenca: null` é a saída do quadro. */
export interface QuadroPresencaEnviarDto {
  readonly campanhaId: number;
  /** Mão num item "Só eu vejo": só o mestre recebe. */
  readonly apenasMestre?: boolean;
  readonly presenca: QuadroPresencaDto | null;
}

/** Presença retransmitida, com a identidade que o servidor conhece. */
export interface QuadroPresencaRecebidaDto {
  readonly campanhaId: number;
  readonly conexaoId: string;
  readonly usuarioId: number;
  readonly papel: TipoCampanhaMembroPapelEnum;
  /**
   * `null` é a saída. Com `privada`, a mão está num item "Só eu vejo": só o mestre recebe o
   * conteúdo, e os demais, `null` — a pessoa continua ali, sem mão.
   */
  readonly presenca: QuadroPresencaDto | null;
  readonly privada?: boolean;
}

/** Quem chega pede que os presentes se anunciem. */
export interface QuadroPresencaPedirDto {
  readonly campanhaId: number;
}
