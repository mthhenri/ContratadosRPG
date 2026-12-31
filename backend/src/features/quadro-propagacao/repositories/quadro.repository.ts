import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import type {
  QuadroCategoriaAlterarDto,
  QuadroCategoriaInternoCriarDto,
  QuadroCategoriaInternoRecuperadaDto,
  QuadroFioAncoraInternoAlterarDto,
  QuadroFioInternoAlterarDto,
  QuadroFioInternoCriarDto,
  QuadroFioInternoRecuperadoDto,
  QuadroInternoListarDto,
  QuadroItemInternoListarDto,
  QuadroLugarCategoriaAlterarDto,
  QuadroLugarInternoCriarDto,
  QuadroLugarInternoPorItemRecuperarDto,
  QuadroLugarInternoQuandoAlterarDto,
  QuadroLugarInternoRecuperadoDto,
  QuadroLugarPosicaoAlterarDto,
  QuadroNotaInternoAlterarDto,
  QuadroNotaInternoCriarDto,
  QuadroNotaInternoRecuperadaDto,
  QuadroPaginaInternoRecuperadaDto,
  QuadroPaginaInternoRecuperarDto,
  QuadroZonaAlterarDto,
  QuadroZonaInternoCriarDto,
  QuadroZonaInternoRecuperadaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroItemEnum } from '@contratados-rpg/shared/enums';
import { QUADRO_DOCUMENTO_TRECHO_MAXIMO } from '@contratados-rpg/shared/validators';
import { BaseRepository } from '../../../core/base/base.repository';
import { KNEX_CONNECTION } from '../../../database/database.provider';

/** Coluna de `quadro_lugar` que guarda a referência de cada tipo de item. */
const COLUNA_ITEM: Readonly<Record<TipoQuadroItemEnum, string>> = {
  [TipoQuadroItemEnum.NOTA]: 'quadro_nota_id',
  [TipoQuadroItemEnum.DOCUMENTO]: 'documento_id',
  [TipoQuadroItemEnum.PAGINA]: 'pagina_caderno_id',
};

/** Contagens usadas nos limites por quadro. */
export type QuadroRecursoContado =
  'quadro_lugar' | 'quadro_fio' | 'quadro_zona' | 'quadro_categoria';

/**
 * Repositório do quadro de investigação — SQL bruto only. Os codigos de `tipo_quadro*` são
 * traduzidos aqui; permissão, privacidade e limites são arbitrados na `QuadroService`.
 *
 * "Privado" é calculado no SQL (`privadoAutorId`): no quadro dos jogadores, uma nota marcada "Só eu
 * vejo" ou uma página `PRIVADA`. No quadro do mestre nada é privado — o quadro inteiro já é dele.
 */
@Injectable()
export class QuadroRepository extends BaseRepository {
  constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
    super(conexao, 'quadro_lugar');
  }

  private dataComoTexto(coluna: string): string {
    return `to_char(${coluna} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
  }

  private idTipo(tabela: string, parametro: string): string {
    return `(SELECT id FROM ${tabela} WHERE codigo = :${parametro} AND is_deleted = false)`;
  }

  // ── Lugares ────────────────────────────────────────────────────────────────

  /** `CASE` do autor de um item "Só eu vejo" no quadro dos jogadores. */
  private autorPrivado(quadro: string, nota: string, pagina: string, tipoPagina: string): string {
    return `CASE
              WHEN ${quadro}.codigo = 'JOGADOR' AND ${nota}.privado THEN ${nota}.usuario_autor_id
              WHEN ${quadro}.codigo = 'JOGADOR' AND ${tipoPagina}.codigo = 'PRIVADA'
                THEN ${pagina}.usuario_autor_id
            END`;
  }

  /**
   * Lugares ativos com o resumo do item. Um lugar cujo item foi excluído nunca sai (o `WHERE` exige
   * o item presente), mesmo que a exclusão lógica do lugar ainda não tenha rodado.
   */
  private selecionarLugares(filtro: string): string {
    return `SELECT quadro_lugar.id,
              quadro_lugar.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS quadro,
              tipo_quadro_item.codigo AS "tipoItem",
              COALESCE(quadro_lugar.quadro_nota_id, quadro_lugar.documento_id,
                       quadro_lugar.pagina_caderno_id) AS "itemId",
              quadro_lugar.posicao_x AS "posicaoX",
              quadro_lugar.posicao_y AS "posicaoY",
              quadro_lugar.largura,
              quadro_lugar.rotacao,
              quadro_categoria.id AS "categoriaId",
              ${this.dataComoTexto('quadro_lugar.created_date')} AS "createdDate",
              autor_lugar.nome AS "presoPorNome",
              (tipo_quadro.codigo = 'JOGADOR' AND tipo_quadro_item.codigo = 'DOCUMENTO' AND EXISTS (
                SELECT 1 FROM campanha_membro AS membro_preso
                INNER JOIN tipo_campanha_membro_papel AS papel_preso
                  ON papel_preso.id = membro_preso.tipo_campanha_membro_papel_id
                 AND papel_preso.is_deleted = false
                WHERE membro_preso.campanha_id = quadro_lugar.campanha_id
                  AND membro_preso.usuario_id = quadro_lugar.usuario_autor_id
                  AND membro_preso.is_deleted = false
                  AND papel_preso.codigo = 'MESTRE')) AS "presoPeloMestre",
              CASE WHEN quadro_lugar.quando_dia IS NOT NULL
                     OR quadro_lugar.quando_minuto IS NOT NULL THEN json_build_object(
                'data', CASE WHEN quadro_lugar.quando_dia IS NOT NULL THEN
                          COALESCE(lpad(quadro_lugar.quando_ano::text, 4, '0'), '-') || '-' ||
                          lpad(quadro_lugar.quando_mes::text, 2, '0') || '-' ||
                          lpad(quadro_lugar.quando_dia::text, 2, '0')
                        END,
                'hora', to_char(make_time(quadro_lugar.quando_minuto / 60,
                                          quadro_lugar.quando_minuto % 60, 0), 'HH24:MI')
              ) END AS quando,
              quadro_lugar.quadro_zona_linha_id AS "linhaZonaId",
              CASE
                WHEN quadro_nota.id IS NOT NULL THEN origem_nota.codigo = 'JOGADOR'
                WHEN pagina_caderno.id IS NOT NULL THEN NOT EXISTS (
                  SELECT 1 FROM campanha_membro
                  INNER JOIN tipo_campanha_membro_papel
                    ON tipo_campanha_membro_papel.id = campanha_membro.tipo_campanha_membro_papel_id
                   AND tipo_campanha_membro_papel.is_deleted = false
                  WHERE campanha_membro.campanha_id = quadro_lugar.campanha_id
                    AND campanha_membro.usuario_id = pagina_caderno.usuario_autor_id
                    AND campanha_membro.is_deleted = false
                    AND tipo_campanha_membro_papel.codigo = 'MESTRE')
                ELSE false
              END AS "dosJogadores",
              CASE WHEN quadro_nota.id IS NOT NULL THEN json_build_object(
                'id', quadro_nota.id,
                'quadroOrigem', origem_nota.codigo,
                'titulo', quadro_nota.titulo,
                'conteudoMarkdown', quadro_nota.conteudo_markdown,
                'usuarioAutorId', quadro_nota.usuario_autor_id,
                'autorNome', autor_nota.nome,
                'privado', quadro_nota.privado,
                'createdDate', ${this.dataComoTexto('quadro_nota.created_date')},
                'updatedDate', ${this.dataComoTexto('quadro_nota.updated_date')}
              ) END AS nota,
              CASE WHEN documento.id IS NOT NULL THEN json_build_object(
                'id', documento.id,
                'titulo', documento.titulo,
                'tipo', tipo_documento.codigo,
                'trecho', LEFT(documento.conteudo_markdown, :trechoMaximo::integer),
                'imagemUrl', documento.imagem_url,
                'revelado', documento.revelado
              ) END AS documento,
              CASE WHEN pagina_caderno.id IS NOT NULL THEN json_build_object(
                'id', pagina_caderno.id,
                'tipo', tipo_pagina_caderno.codigo,
                'titulo', pagina_caderno.titulo,
                'conteudoMarkdown', pagina_caderno.conteudo_markdown,
                'usuarioAutorId', pagina_caderno.usuario_autor_id,
                'autorNome', autor_pagina.nome,
                'privado', tipo_pagina_caderno.codigo = 'PRIVADA',
                'createdDate', ${this.dataComoTexto('pagina_caderno.created_date')},
                'updatedDate', ${this.dataComoTexto('pagina_caderno.updated_date')}
              ) END AS pagina,
              ${this.autorPrivado('tipo_quadro', 'quadro_nota', 'pagina_caderno', 'tipo_pagina_caderno')}
                AS "privadoAutorId"
       FROM quadro_lugar
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_lugar.tipo_quadro_id AND tipo_quadro.is_deleted = false
       INNER JOIN tipo_quadro_item
         ON tipo_quadro_item.id = quadro_lugar.tipo_quadro_item_id
        AND tipo_quadro_item.is_deleted = false
       LEFT JOIN usuario AS autor_lugar
         ON autor_lugar.id = quadro_lugar.usuario_autor_id AND autor_lugar.is_deleted = false
       LEFT JOIN quadro_categoria
         ON quadro_categoria.id = quadro_lugar.quadro_categoria_id
        AND quadro_categoria.is_deleted = false
       LEFT JOIN quadro_nota
         ON quadro_nota.id = quadro_lugar.quadro_nota_id AND quadro_nota.is_deleted = false
       LEFT JOIN tipo_quadro AS origem_nota
         ON origem_nota.id = quadro_nota.tipo_quadro_id AND origem_nota.is_deleted = false
       LEFT JOIN usuario AS autor_nota
         ON autor_nota.id = quadro_nota.usuario_autor_id AND autor_nota.is_deleted = false
       LEFT JOIN documento
         ON documento.id = quadro_lugar.documento_id AND documento.is_deleted = false
       LEFT JOIN tipo_documento
         ON tipo_documento.id = documento.tipo_documento_id AND tipo_documento.is_deleted = false
       LEFT JOIN pagina_caderno
         ON pagina_caderno.id = quadro_lugar.pagina_caderno_id
        AND pagina_caderno.is_deleted = false
        AND (pagina_caderno.usuario_autor_id IS NULL OR EXISTS (
          SELECT 1 FROM campanha_membro AS membro_autor
          WHERE membro_autor.campanha_id = pagina_caderno.campanha_id
            AND membro_autor.usuario_id = pagina_caderno.usuario_autor_id
            AND membro_autor.is_deleted = false))
       LEFT JOIN tipo_pagina_caderno
         ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
        AND tipo_pagina_caderno.is_deleted = false
       LEFT JOIN usuario AS autor_pagina
         ON autor_pagina.id = pagina_caderno.usuario_autor_id AND autor_pagina.is_deleted = false
       WHERE quadro_lugar.is_deleted = false
         AND COALESCE(quadro_nota.id, documento.id, pagina_caderno.id) IS NOT NULL
         AND ${filtro}`;
  }

  async listarLugares(dto: QuadroInternoListarDto): Promise<QuadroLugarInternoRecuperadoDto[]> {
    return this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
      `${this.selecionarLugares(
        'quadro_lugar.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro',
      )} ORDER BY quadro_lugar.id ASC`,
      {
        campanhaId: dto.campanhaId,
        quadro: dto.quadro,
        trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO,
      },
    );
  }

  async recuperarLugar(id: number): Promise<QuadroLugarInternoRecuperadoDto | null> {
    const [lugar] = await this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
      this.selecionarLugares('quadro_lugar.id = :id'),
      { id, trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO },
    );
    return lugar ?? null;
  }

  async recuperarLugarPorItem(
    dto: QuadroLugarInternoPorItemRecuperarDto,
  ): Promise<QuadroLugarInternoRecuperadoDto | null> {
    const [lugar] = await this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
      this.selecionarLugares(
        `quadro_lugar.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro
         AND quadro_lugar.${COLUNA_ITEM[dto.tipoItem]} = :itemId`,
      ),
      {
        campanhaId: dto.campanhaId,
        quadro: dto.quadro,
        itemId: dto.itemId,
        trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO,
      },
    );
    return lugar ?? null;
  }

  /** Lugares de um item nos dois quadros, com o item presente. */
  async listarLugaresDoItem(
    dto: QuadroItemInternoListarDto,
  ): Promise<QuadroLugarInternoRecuperadoDto[]> {
    return this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
      this.selecionarLugares(`quadro_lugar.${COLUNA_ITEM[dto.tipoItem]} = :itemId`),
      { itemId: dto.itemId, trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO },
    );
  }

  /**
   * Insere o lugar. Devolve `null` quando o item já tem um lugar ativo naquele quadro — inclusive na
   * corrida entre dois pedidos, que o índice único resolve.
   */
  async criarLugar(dto: QuadroLugarInternoCriarDto): Promise<number | null> {
    const [lugar] = await this.executarConsulta<{ id: number }>(
      `INSERT INTO quadro_lugar
         (campanha_id, tipo_quadro_id, tipo_quadro_item_id, quadro_nota_id, documento_id,
          pagina_caderno_id, quadro_categoria_id, posicao_x, posicao_y, largura, rotacao,
          usuario_autor_id, created_date, updated_date, is_deleted)
       SELECT :campanhaId,
              ${this.idTipo('tipo_quadro', 'quadro')},
              ${this.idTipo('tipo_quadro_item', 'tipoItem')},
              :notaId::integer, :documentoId::integer, :paginaId::integer, :categoriaId::integer,
              :posicaoX, :posicaoY, :largura, :rotacao,
              :usuarioAutorId, NOW(), NOW(), false
       ON CONFLICT DO NOTHING
       RETURNING id`,
      {
        campanhaId: dto.campanhaId,
        quadro: dto.quadro,
        tipoItem: dto.tipoItem,
        notaId: dto.tipoItem === TipoQuadroItemEnum.NOTA ? dto.itemId : null,
        documentoId: dto.tipoItem === TipoQuadroItemEnum.DOCUMENTO ? dto.itemId : null,
        paginaId: dto.tipoItem === TipoQuadroItemEnum.PAGINA ? dto.itemId : null,
        categoriaId: dto.categoriaId,
        posicaoX: dto.posicaoX,
        posicaoY: dto.posicaoY,
        largura: dto.largura,
        rotacao: dto.rotacao,
        usuarioAutorId: dto.usuarioAutorId,
      },
    );
    return lugar?.id ?? null;
  }

  async alterarPosicaoLugar(dto: QuadroLugarPosicaoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_lugar
       SET posicao_x = :posicaoX, posicao_y = :posicaoY, updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id: dto.id, posicaoX: dto.posicaoX, posicaoY: dto.posicaoY },
    );
  }

  async alterarCategoriaLugar(dto: QuadroLugarCategoriaAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_lugar
       SET quadro_categoria_id = :categoriaId::integer, updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id: dto.id, categoriaId: dto.categoriaId },
    );
  }

  async alterarQuandoLugar(dto: QuadroLugarInternoQuandoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_lugar
       SET quando_ano = :quandoAno::integer, quando_mes = :quandoMes::integer,
           quando_dia = :quandoDia::integer, quando_minuto = :quandoMinuto::integer,
           quadro_zona_linha_id = (
             SELECT quadro_zona.id FROM quadro_zona
             WHERE quadro_zona.id = :linhaZonaId::integer AND quadro_zona.is_deleted = false
             FOR SHARE),
           updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      {
        id: dto.id,
        quandoAno: dto.quandoAno,
        quandoMes: dto.quandoMes,
        quandoDia: dto.quandoDia,
        quandoMinuto: dto.quandoMinuto,
        linhaZonaId: dto.linhaZonaId,
      },
    );
  }

  async removerLugar(id: number): Promise<void> {
    await this.executarSoftDelete(id);
  }

  /** Exclusão lógica de todos os lugares de um item, e dos fios deles, nos dois quadros. */
  async excluirLugaresDoItem(dto: QuadroItemInternoListarDto): Promise<void> {
    const coluna = COLUNA_ITEM[dto.tipoItem];
    // `ANY (ARRAY(...))` acha os lugares primeiro e usa o índice de cada ponta do fio; com `EXISTS` ou
    // `IN`, o Postgres lê os fios de todas as campanhas.
    const lugaresDoItem = `ARRAY(SELECT quadro_lugar.id FROM quadro_lugar
         WHERE quadro_lugar.${coluna} = :itemId AND quadro_lugar.is_deleted = false)`;
    await this.executarComando(
      `UPDATE quadro_fio SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE is_deleted = false
         AND (quadro_lugar_origem_id = ANY (${lugaresDoItem})
           OR quadro_lugar_destino_id = ANY (${lugaresDoItem}))`,
      { itemId: dto.itemId },
    );
    await this.executarComando(
      `UPDATE quadro_lugar SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE ${coluna} = :itemId AND is_deleted = false`,
      { itemId: dto.itemId },
    );
  }

  // ── Notas ──────────────────────────────────────────────────────────────────

  private selecionarNotas(filtro: string): string {
    return `SELECT quadro_nota.id,
              quadro_nota.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS "quadroOrigem",
              quadro_nota.titulo,
              quadro_nota.conteudo_markdown AS "conteudoMarkdown",
              quadro_nota.usuario_autor_id AS "usuarioAutorId",
              usuario.nome AS "autorNome",
              quadro_nota.privado,
              ${this.dataComoTexto('quadro_nota.created_date')} AS "createdDate",
              ${this.dataComoTexto('quadro_nota.updated_date')} AS "updatedDate"
       FROM quadro_nota
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_nota.tipo_quadro_id AND tipo_quadro.is_deleted = false
       LEFT JOIN usuario
         ON usuario.id = quadro_nota.usuario_autor_id AND usuario.is_deleted = false
       WHERE quadro_nota.is_deleted = false AND ${filtro}`;
  }

  async recuperarNota(id: number): Promise<QuadroNotaInternoRecuperadaDto | null> {
    const [nota] = await this.executarConsulta<QuadroNotaInternoRecuperadaDto>(
      this.selecionarNotas('quadro_nota.id = :id'),
      { id },
    );
    return nota ?? null;
  }

  /** Notas nascidas no quadro que não têm lugar ativo nele. */
  async listarNotasSoltas(dto: QuadroInternoListarDto): Promise<QuadroNotaInternoRecuperadaDto[]> {
    return this.executarConsulta<QuadroNotaInternoRecuperadaDto>(
      `${this.selecionarNotas(
        `quadro_nota.campanha_id = :campanhaId
         AND tipo_quadro.codigo = :quadro
         AND NOT EXISTS (
           SELECT 1 FROM quadro_lugar
           WHERE quadro_lugar.quadro_nota_id = quadro_nota.id
             AND quadro_lugar.tipo_quadro_id = quadro_nota.tipo_quadro_id
             AND quadro_lugar.is_deleted = false)`,
      )} ORDER BY quadro_nota.updated_date DESC, quadro_nota.id DESC`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
  }

  async criarNota(dto: QuadroNotaInternoCriarDto): Promise<number> {
    const [nota] = await this.executarConsulta<{ id: number }>(
      `INSERT INTO quadro_nota
         (campanha_id, usuario_autor_id, tipo_quadro_id, titulo, conteudo_markdown, privado,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, :usuarioAutorId,
              ${this.idTipo('tipo_quadro', 'quadroOrigem')},
              :titulo, :conteudoMarkdown, :privado,
              NOW(), NOW(), false
       RETURNING id`,
      {
        campanhaId: dto.campanhaId,
        usuarioAutorId: dto.usuarioAutorId,
        quadroOrigem: dto.quadroOrigem,
        titulo: dto.titulo,
        conteudoMarkdown: dto.conteudoMarkdown,
        privado: dto.privado,
      },
    );
    return nota.id;
  }

  /**
   * Só o autor muda `privado`, e quem não é autor não grava numa nota que virou privada — as duas
   * condições no próprio `UPDATE`, porque a leitura que a service fez pode estar velha. Devolve
   * `false` quando nada foi gravado.
   */
  async alterarNota(dto: QuadroNotaInternoAlterarDto): Promise<boolean> {
    const alteradas = await this.executarComando(
      `UPDATE quadro_nota
       SET titulo = :titulo, conteudo_markdown = :conteudoMarkdown,
           privado = CASE WHEN usuario_autor_id = :usuarioEditorId THEN :privado::boolean
                          ELSE privado END,
           updated_date = NOW()
       WHERE id = :id AND is_deleted = false
         AND (usuario_autor_id = :usuarioEditorId OR privado = false)`,
      {
        id: dto.id,
        titulo: dto.titulo,
        conteudoMarkdown: dto.conteudoMarkdown,
        privado: dto.privado,
        usuarioEditorId: dto.usuarioEditorId,
      },
    );
    return alteradas > 0;
  }

  async excluirNota(id: number): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_nota
       SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id },
    );
  }

  // ── Páginas ────────────────────────────────────────────────────────────────

  /**
   * Páginas ativas com o quadro onde moram: privada de quem é mestre, no do mestre; as demais, no
   * dos jogadores. A privada de quem saiu da campanha não sai, como já não sai no Caderno.
   */
  private selecionarPaginas(filtro: string): string {
    return `SELECT * FROM (
       SELECT pagina_caderno.id,
              pagina_caderno.campanha_id AS "campanhaId",
              CASE WHEN tipo_campanha_membro_papel.codigo = 'MESTRE' THEN 'MESTRE'
                   ELSE 'JOGADOR' END AS "quadroOrigem",
              tipo_pagina_caderno.codigo AS tipo,
              pagina_caderno.titulo,
              pagina_caderno.conteudo_markdown AS "conteudoMarkdown",
              pagina_caderno.usuario_autor_id AS "usuarioAutorId",
              usuario.nome AS "autorNome",
              tipo_pagina_caderno.codigo = 'PRIVADA' AS privado,
              ${this.dataComoTexto('pagina_caderno.created_date')} AS "createdDate",
              ${this.dataComoTexto('pagina_caderno.updated_date')} AS "updatedDate"
       FROM pagina_caderno
       INNER JOIN campanha
         ON campanha.id = pagina_caderno.campanha_id AND campanha.is_deleted = false
       INNER JOIN tipo_pagina_caderno
         ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
        AND tipo_pagina_caderno.is_deleted = false
       LEFT JOIN usuario
         ON usuario.id = pagina_caderno.usuario_autor_id AND usuario.is_deleted = false
       LEFT JOIN campanha_membro
         ON campanha_membro.campanha_id = pagina_caderno.campanha_id
        AND campanha_membro.usuario_id = pagina_caderno.usuario_autor_id
        AND campanha_membro.is_deleted = false
       LEFT JOIN tipo_campanha_membro_papel
         ON tipo_campanha_membro_papel.id = campanha_membro.tipo_campanha_membro_papel_id
        AND tipo_campanha_membro_papel.is_deleted = false
       WHERE pagina_caderno.is_deleted = false
         AND (pagina_caderno.usuario_autor_id IS NULL OR campanha_membro.id IS NOT NULL)
     ) AS pagina
     WHERE ${filtro}`;
  }

  async recuperarPagina(
    dto: QuadroPaginaInternoRecuperarDto,
  ): Promise<QuadroPaginaInternoRecuperadaDto | null> {
    const [pagina] = await this.executarConsulta<QuadroPaginaInternoRecuperadaDto>(
      this.selecionarPaginas('pagina.id = :id'),
      { id: dto.id },
    );
    return pagina ?? null;
  }

  /** Páginas que moram no quadro e não têm lugar ativo nele. */
  async listarPaginasSoltas(
    dto: QuadroInternoListarDto,
  ): Promise<QuadroPaginaInternoRecuperadaDto[]> {
    return this.executarConsulta<QuadroPaginaInternoRecuperadaDto>(
      `${this.selecionarPaginas(
        `pagina."campanhaId" = :campanhaId
         AND pagina."quadroOrigem" = :quadro
         AND NOT EXISTS (
           SELECT 1 FROM quadro_lugar
           WHERE quadro_lugar.pagina_caderno_id = pagina.id
             AND quadro_lugar.tipo_quadro_id = ${this.idTipo('tipo_quadro', 'quadro')}
             AND quadro_lugar.is_deleted = false)`,
      )} ORDER BY pagina."updatedDate" DESC, pagina.id DESC`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
  }

  // ── Fios ───────────────────────────────────────────────────────────────────

  /** Fios ativos com as duas pontas ativas, e o autor de cada ponta privada. */
  private selecionarFios(filtro: string): string {
    const ponta = (apelido: string): string => `
       INNER JOIN quadro_lugar AS ${apelido}
         ON ${apelido}.id = quadro_fio.quadro_lugar_${apelido}_id AND ${apelido}.is_deleted = false
       LEFT JOIN documento AS documento_${apelido}
         ON documento_${apelido}.id = ${apelido}.documento_id
        AND documento_${apelido}.is_deleted = false
       LEFT JOIN quadro_nota AS nota_${apelido}
         ON nota_${apelido}.id = ${apelido}.quadro_nota_id AND nota_${apelido}.is_deleted = false
       LEFT JOIN pagina_caderno AS pagina_${apelido}
         ON pagina_${apelido}.id = ${apelido}.pagina_caderno_id
        AND pagina_${apelido}.is_deleted = false
       LEFT JOIN tipo_pagina_caderno AS tipo_pagina_${apelido}
         ON tipo_pagina_${apelido}.id = pagina_${apelido}.tipo_pagina_caderno_id
        AND tipo_pagina_${apelido}.is_deleted = false`;
    const autor = (apelido: string): string =>
      this.autorPrivado(
        'tipo_quadro',
        `nota_${apelido}`,
        `pagina_${apelido}`,
        `tipo_pagina_${apelido}`,
      );
    return `SELECT quadro_fio.id,
              quadro_fio.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS quadro,
              quadro_fio.quadro_lugar_origem_id AS "lugarOrigemId",
              quadro_fio.quadro_lugar_destino_id AS "lugarDestinoId",
              quadro_fio.rotulo,
              quadro_fio.duvida,
              quadro_fio.ancora_origem AS "ancoraOrigem",
              ${autor('origem')} AS "origemPrivadoAutorId",
              ${autor('destino')} AS "destinoPrivadoAutorId",
              (tipo_quadro.codigo = 'JOGADOR' AND documento_origem.revelado IS FALSE)
                AS "origemOculta",
              (tipo_quadro.codigo = 'JOGADOR' AND documento_destino.revelado IS FALSE)
                AS "destinoOculta"
       FROM quadro_fio
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_fio.tipo_quadro_id AND tipo_quadro.is_deleted = false
       ${ponta('origem')}
       ${ponta('destino')}
       WHERE quadro_fio.is_deleted = false AND ${filtro}`;
  }

  async listarFios(dto: QuadroInternoListarDto): Promise<QuadroFioInternoRecuperadoDto[]> {
    return this.executarConsulta<QuadroFioInternoRecuperadoDto>(
      `${this.selecionarFios(
        'quadro_fio.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro',
      )} ORDER BY quadro_fio.id ASC`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
  }

  async recuperarFio(id: number): Promise<QuadroFioInternoRecuperadoDto | null> {
    const [fio] = await this.executarConsulta<QuadroFioInternoRecuperadoDto>(
      this.selecionarFios('quadro_fio.id = :id'),
      { id },
    );
    return fio ?? null;
  }

  /** Fios que tocam um lugar, em qualquer ponta. */
  async listarFiosDoLugar(lugarId: number): Promise<QuadroFioInternoRecuperadoDto[]> {
    return this.executarConsulta<QuadroFioInternoRecuperadoDto>(
      this.selecionarFios(
        `(quadro_fio.quadro_lugar_origem_id = :lugarId
          OR quadro_fio.quadro_lugar_destino_id = :lugarId)`,
      ),
      { lugarId },
    );
  }

  async criarFio(dto: QuadroFioInternoCriarDto): Promise<number> {
    const [fio] = await this.executarConsulta<{ id: number }>(
      `INSERT INTO quadro_fio
         (campanha_id, tipo_quadro_id, quadro_lugar_origem_id, quadro_lugar_destino_id, rotulo,
          duvida, ancora_origem, ancora_destino, created_date, updated_date, is_deleted)
       SELECT :campanhaId,
              ${this.idTipo('tipo_quadro', 'quadro')},
              :lugarOrigemId, :lugarDestinoId, :rotulo, :duvida, CAST(:ancoraOrigem AS JSONB), NULL,
              NOW(), NOW(), false
       RETURNING id`,
      {
        campanhaId: dto.campanhaId,
        quadro: dto.quadro,
        lugarOrigemId: dto.lugarOrigemId,
        lugarDestinoId: dto.lugarDestinoId,
        rotulo: dto.rotulo,
        duvida: dto.duvida,
        ancoraOrigem: dto.ancoraOrigem ? JSON.stringify(dto.ancoraOrigem) : null,
      },
    );
    return fio.id;
  }

  async alterarFio(dto: QuadroFioInternoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_fio
       SET rotulo = :rotulo, duvida = :duvida,
           ancora_origem = COALESCE(CAST(:ancoraOrigem AS JSONB), ancora_origem),
           updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      {
        id: dto.id,
        rotulo: dto.rotulo,
        duvida: dto.duvida,
        ancoraOrigem: dto.ancoraOrigem ? JSON.stringify(dto.ancoraOrigem) : null,
      },
    );
  }

  async alterarAncoraDoFio(dto: QuadroFioAncoraInternoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_fio SET ancora_origem = CAST(:ancoraOrigem AS JSONB), updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id: dto.id, ancoraOrigem: JSON.stringify(dto.ancoraOrigem) },
    );
  }

  async excluirFio(id: number): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_fio SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id },
    );
  }

  /** Exclusão lógica dos fios que tocam um lugar. */
  async excluirFiosDoLugar(lugarId: number): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_fio SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE (quadro_lugar_origem_id = :lugarId OR quadro_lugar_destino_id = :lugarId)
         AND is_deleted = false`,
      { lugarId },
    );
  }

  // ── Zonas ──────────────────────────────────────────────────────────────────

  private selecionarZonas(filtro: string): string {
    return `SELECT quadro_zona.id,
              quadro_zona.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS quadro,
              tipo_quadro_zona.codigo AS tipo,
              quadro_zona.nome,
              quadro_zona.posicao_x AS "posicaoX",
              quadro_zona.posicao_y AS "posicaoY",
              quadro_zona.largura
       FROM quadro_zona
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_zona.tipo_quadro_id AND tipo_quadro.is_deleted = false
       INNER JOIN tipo_quadro_zona
         ON tipo_quadro_zona.id = quadro_zona.tipo_quadro_zona_id
        AND tipo_quadro_zona.is_deleted = false
       WHERE quadro_zona.is_deleted = false AND ${filtro}`;
  }

  async listarZonas(dto: QuadroInternoListarDto): Promise<QuadroZonaInternoRecuperadaDto[]> {
    return this.executarConsulta<QuadroZonaInternoRecuperadaDto>(
      `${this.selecionarZonas(
        'quadro_zona.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro',
      )} ORDER BY quadro_zona.id ASC`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
  }

  async recuperarZona(id: number): Promise<QuadroZonaInternoRecuperadaDto | null> {
    const [zona] = await this.executarConsulta<QuadroZonaInternoRecuperadaDto>(
      this.selecionarZonas('quadro_zona.id = :id'),
      { id },
    );
    return zona ?? null;
  }

  async criarZona(dto: QuadroZonaInternoCriarDto): Promise<number> {
    const [zona] = await this.executarConsulta<{ id: number }>(
      `INSERT INTO quadro_zona
         (campanha_id, tipo_quadro_id, tipo_quadro_zona_id, nome, posicao_x, posicao_y, largura,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId,
              ${this.idTipo('tipo_quadro', 'quadro')},
              ${this.idTipo('tipo_quadro_zona', 'tipo')},
              :nome, :posicaoX, :posicaoY, :largura::integer,
              NOW(), NOW(), false
       RETURNING id`,
      {
        campanhaId: dto.campanhaId,
        quadro: dto.quadro,
        tipo: dto.tipo,
        nome: dto.nome,
        posicaoX: dto.posicaoX,
        posicaoY: dto.posicaoY,
        largura: dto.largura,
      },
    );
    return zona.id;
  }

  async alterarZona(dto: QuadroZonaAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_zona
       SET nome = :nome, posicao_x = :posicaoX, posicao_y = :posicaoY,
           largura = :largura::integer, updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      {
        id: dto.id,
        nome: dto.nome,
        posicaoX: dto.posicaoX,
        posicaoY: dto.posicaoY,
        largura: dto.largura ?? null,
      },
    );
  }

  /** Os itens da zona excluída saem da linha e mantêm o "Quando". */
  async excluirZona(id: number): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_lugar SET quadro_zona_linha_id = NULL, updated_date = NOW()
       WHERE quadro_zona_linha_id = :id AND is_deleted = false`,
      { id },
    );
    await this.executarComando(
      `UPDATE quadro_zona SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id },
    );
  }

  // ── Categorias ─────────────────────────────────────────────────────────────

  private selecionarCategorias(filtro: string): string {
    return `SELECT quadro_categoria.id,
              quadro_categoria.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS quadro,
              quadro_categoria.nome,
              tipo_quadro_categoria_cor.codigo AS cor,
              quadro_categoria.ordem
       FROM quadro_categoria
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_categoria.tipo_quadro_id AND tipo_quadro.is_deleted = false
       INNER JOIN tipo_quadro_categoria_cor
         ON tipo_quadro_categoria_cor.id = quadro_categoria.tipo_quadro_categoria_cor_id
        AND tipo_quadro_categoria_cor.is_deleted = false
       WHERE quadro_categoria.is_deleted = false AND ${filtro}`;
  }

  async listarCategorias(
    dto: QuadroInternoListarDto,
  ): Promise<QuadroCategoriaInternoRecuperadaDto[]> {
    return this.executarConsulta<QuadroCategoriaInternoRecuperadaDto>(
      `${this.selecionarCategorias(
        'quadro_categoria.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro',
      )} ORDER BY quadro_categoria.ordem ASC, quadro_categoria.id ASC`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
  }

  async recuperarCategoria(id: number): Promise<QuadroCategoriaInternoRecuperadaDto | null> {
    const [categoria] = await this.executarConsulta<QuadroCategoriaInternoRecuperadaDto>(
      this.selecionarCategorias('quadro_categoria.id = :id'),
      { id },
    );
    return categoria ?? null;
  }

  /** Cria no fim da lista do quadro. */
  async criarCategoria(dto: QuadroCategoriaInternoCriarDto): Promise<number> {
    const [categoria] = await this.executarConsulta<{ id: number }>(
      `INSERT INTO quadro_categoria
         (campanha_id, tipo_quadro_id, tipo_quadro_categoria_cor_id, nome, ordem,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId,
              ${this.idTipo('tipo_quadro', 'quadro')},
              ${this.idTipo('tipo_quadro_categoria_cor', 'cor')},
              :nome,
              (SELECT COALESCE(MAX(categoria_ordem.ordem), 0) + 1
               FROM quadro_categoria AS categoria_ordem
               WHERE categoria_ordem.campanha_id = :campanhaId
                 AND categoria_ordem.tipo_quadro_id = ${this.idTipo('tipo_quadro', 'quadro')}
                 AND categoria_ordem.is_deleted = false),
              NOW(), NOW(), false
       RETURNING id`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro, cor: dto.cor, nome: dto.nome },
    );
    return categoria.id;
  }

  async alterarCategoria(dto: QuadroCategoriaAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_categoria
       SET nome = :nome,
           tipo_quadro_categoria_cor_id = ${this.idTipo('tipo_quadro_categoria_cor', 'cor')},
           updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id: dto.id, nome: dto.nome, cor: dto.cor },
    );
  }

  /** Exclui a categoria e deixa os lugares dela sem categoria. */
  async excluirCategoria(id: number): Promise<void> {
    await this.executarComando(
      `UPDATE quadro_lugar SET quadro_categoria_id = NULL, updated_date = NOW()
       WHERE quadro_categoria_id = :id AND is_deleted = false`,
      { id },
    );
    await this.executarComando(
      `UPDATE quadro_categoria SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
      { id },
    );
  }

  // ── Limites ────────────────────────────────────────────────────────────────

  /** Trava o quadro até o fim da transação, para a colocação automática não correr em paralelo. */
  async travarQuadro(dto: QuadroInternoListarDto): Promise<void> {
    await this.executarConsulta(
      `SELECT pg_advisory_xact_lock(:campanhaId, ${this.idTipo('tipo_quadro', 'quadro')})`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
  }

  /** Quantos registros ativos de um recurso o quadro tem. */
  async contar(recurso: QuadroRecursoContado, dto: QuadroInternoListarDto): Promise<number> {
    const [linha] = await this.executarConsulta<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM ${recurso}
       WHERE campanha_id = :campanhaId
         AND tipo_quadro_id = ${this.idTipo('tipo_quadro', 'quadro')}
         AND is_deleted = false`,
      { campanhaId: dto.campanhaId, quadro: dto.quadro },
    );
    return Number(linha?.total ?? 0);
  }
}
