import { Inject, Injectable } from "@nestjs/common";
import type {
    QuadroCategoriaAlterarDto,
    QuadroCategoriaExcluirDto,
    QuadroCategoriaInternoCriarDto,
    QuadroCategoriaInternoRecuperadaDto,
    QuadroCategoriaRecuperarDto,
    QuadroFioAncoraInternoAlterarDto,
    QuadroFioExcluirDto,
    QuadroFioInternoAlterarDto,
    QuadroFioInternoCriarDto,
    QuadroFioInternoRecuperadoDto,
    QuadroFioRecuperarDto,
    QuadroInternoListarDto,
    QuadroItemInternoListarDto,
    QuadroLugarCategoriaAlterarDto,
    QuadroLugarFiosExcluirDto,
    QuadroLugarFiosListarDto,
    QuadroLugarInternoCriarDto,
    QuadroLugarInternoPorItemRecuperarDto,
    QuadroLugarInternoQuandoAlterarDto,
    QuadroLugarInternoRecuperadoDto,
    QuadroLugarPosicaoAlterarDto,
    QuadroLugarRecuperarDto,
    QuadroLugarRemoverDto,
    QuadroNotaExcluirDto,
    QuadroNotaInternoAlterarDto,
    QuadroNotaInternoCriarDto,
    QuadroNotaInternoRecuperadaDto,
    QuadroNotaRecuperarDto,
    QuadroPaginaInternoRecuperadaDto,
    QuadroPaginaInternoRecuperarDto,
    QuadroRecursoContarDto,
    QuadroTravarDto,
    QuadroZonaAlterarDto,
    QuadroZonaExcluirDto,
    QuadroZonaInternoCriarDto,
    QuadroZonaInternoRecuperadaDto,
    QuadroZonaRecuperarDto,
} from "@contratados-rpg/shared/dtos/quadro";
import { QuadroRecursoContadoEnum, TipoQuadroItemEnum } from "@contratados-rpg/shared/enums";
import { QUADRO_DOCUMENTO_TRECHO_MAXIMO } from "@contratados-rpg/shared/validators";
import type { Knex } from "knex";
import { BaseRepository } from "../../../core/base/base.repository";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/** Coluna de `quadro_lugar` que guarda a referência de cada tipo de item. */
const COLUNA_ITEM: Readonly<Record<TipoQuadroItemEnum, string>> = {
    [TipoQuadroItemEnum.NOTA]: "quadro_nota_id",
    [TipoQuadroItemEnum.DOCUMENTO]: "documento_id",
    [TipoQuadroItemEnum.PAGINA]: "pagina_caderno_id",
};

/** Tabela de cada recurso que tem limite por quadro. */
const TABELA_RECURSO: Readonly<Record<QuadroRecursoContadoEnum, string>> = {
    [QuadroRecursoContadoEnum.LUGAR]: "quadro_lugar",
    [QuadroRecursoContadoEnum.FIO]: "quadro_fio",
    [QuadroRecursoContadoEnum.ZONA]: "quadro_zona",
    [QuadroRecursoContadoEnum.CATEGORIA]: "quadro_categoria",
};

function montarDataTexto(coluna: string): string {
    const texto = `to_char(${coluna} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

    return texto;
}

function montarIdTipo(tabela: string, parametro: string): string {
    const consulta = `(SELECT id FROM ${tabela} WHERE codigo = :${parametro} AND is_deleted = false)`;

    return consulta;
}

/** `CASE` do autor de um item "Só eu vejo" no quadro dos jogadores. */
function montarAutorPrivado(nota: string, pagina: string, tipoPagina: string): string {
    const caso = `CASE
              WHEN tipo_quadro.codigo = 'JOGADOR' AND ${nota}.privado THEN ${nota}.usuario_autor_id
              WHEN tipo_quadro.codigo = 'JOGADOR' AND ${tipoPagina}.codigo = 'PRIVADA'
                THEN ${pagina}.usuario_autor_id
            END`;

    return caso;
}

/** As junções de uma ponta do fio: o lugar e o item que está nele. */
function montarPontaFio(apelido: string): string {
    const juncoes = `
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

    return juncoes;
}

/**
 * Lugares ativos com o resumo do item. Um lugar cujo item foi excluído nunca sai (o `WHERE` exige o
 * item presente), mesmo que a exclusão lógica do lugar ainda não tenha rodado. Quem usa acrescenta o
 * filtro com `AND`.
 */
const SELECAO_LUGARES = `SELECT quadro_lugar.id,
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
              ${montarDataTexto("quadro_lugar.created_date")} AS "createdDate",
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
                'createdDate', ${montarDataTexto("quadro_nota.created_date")},
                'updatedDate', ${montarDataTexto("quadro_nota.updated_date")}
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
                'createdDate', ${montarDataTexto("pagina_caderno.created_date")},
                'updatedDate', ${montarDataTexto("pagina_caderno.updated_date")}
              ) END AS pagina,
              ${montarAutorPrivado("quadro_nota", "pagina_caderno", "tipo_pagina_caderno")}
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
         AND COALESCE(quadro_nota.id, documento.id, pagina_caderno.id) IS NOT NULL`;

/** Notas ativas. Quem usa acrescenta o filtro com `AND`. */
const SELECAO_NOTAS = `SELECT quadro_nota.id,
              quadro_nota.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS "quadroOrigem",
              quadro_nota.titulo,
              quadro_nota.conteudo_markdown AS "conteudoMarkdown",
              quadro_nota.usuario_autor_id AS "usuarioAutorId",
              usuario.nome AS "autorNome",
              quadro_nota.privado,
              ${montarDataTexto("quadro_nota.created_date")} AS "createdDate",
              ${montarDataTexto("quadro_nota.updated_date")} AS "updatedDate"
       FROM quadro_nota
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_nota.tipo_quadro_id AND tipo_quadro.is_deleted = false
       LEFT JOIN usuario
         ON usuario.id = quadro_nota.usuario_autor_id AND usuario.is_deleted = false
       WHERE quadro_nota.is_deleted = false`;

/**
 * Páginas ativas com o quadro onde moram: privada de quem é mestre, no do mestre; as demais, no dos
 * jogadores. A privada de quem saiu da campanha não sai, como já não sai no Caderno. Quem usa
 * acrescenta o `WHERE`, sobre o apelido `pagina`.
 */
const SELECAO_PAGINAS = `SELECT * FROM (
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
              ${montarDataTexto("pagina_caderno.created_date")} AS "createdDate",
              ${montarDataTexto("pagina_caderno.updated_date")} AS "updatedDate"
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
     ) AS pagina`;

/** Fios ativos com as duas pontas ativas, e o autor de cada ponta privada. Filtro com `AND`. */
const SELECAO_FIOS = `SELECT quadro_fio.id,
              quadro_fio.campanha_id AS "campanhaId",
              tipo_quadro.codigo AS quadro,
              quadro_fio.quadro_lugar_origem_id AS "lugarOrigemId",
              quadro_fio.quadro_lugar_destino_id AS "lugarDestinoId",
              quadro_fio.rotulo,
              quadro_fio.duvida,
              quadro_fio.ancora_origem AS "ancoraOrigem",
              ${montarAutorPrivado("nota_origem", "pagina_origem", "tipo_pagina_origem")} AS "origemPrivadoAutorId",
              ${montarAutorPrivado("nota_destino", "pagina_destino", "tipo_pagina_destino")}
                AS "destinoPrivadoAutorId",
              (tipo_quadro.codigo = 'JOGADOR' AND documento_origem.revelado IS FALSE)
                AS "origemOculta",
              (tipo_quadro.codigo = 'JOGADOR' AND documento_destino.revelado IS FALSE)
                AS "destinoOculta"
       FROM quadro_fio
       INNER JOIN tipo_quadro
         ON tipo_quadro.id = quadro_fio.tipo_quadro_id AND tipo_quadro.is_deleted = false
       ${montarPontaFio("origem")}
       ${montarPontaFio("destino")}
       WHERE quadro_fio.is_deleted = false`;

const SELECAO_ZONAS = `SELECT quadro_zona.id,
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
       WHERE quadro_zona.is_deleted = false`;

const SELECAO_CATEGORIAS = `SELECT quadro_categoria.id,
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
       WHERE quadro_categoria.is_deleted = false`;

/**
 * SQL do quadro de investigação. Os códigos de `tipo_quadro*` são traduzidos aqui; permissão,
 * privacidade e limites são da service.
 *
 * "Privado" é calculado no SQL (`privadoAutorId`): no quadro dos jogadores, uma nota marcada "Só eu
 * vejo" ou uma página `PRIVADA`. No quadro do mestre nada é privado, porque o quadro inteiro é dele.
 */
@Injectable()
export class QuadroRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "quadro_lugar");
    }

    // ── Lugares ────────────────────────────────────────────────────────────────

    async listarLugares(dto: QuadroInternoListarDto): Promise<QuadroLugarInternoRecuperadoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO,
        };

        const lugares = await this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
            `${SELECAO_LUGARES}
             AND quadro_lugar.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro
             ORDER BY quadro_lugar.id ASC`,
            parametros,
        );

        return lugares;
    }

    async recuperarLugar(dto: QuadroLugarRecuperarDto): Promise<QuadroLugarInternoRecuperadoDto | null> {
        const parametros = {
            id: dto.id,
            trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO,
        };

        const [linha] = await this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
            `${SELECAO_LUGARES} AND quadro_lugar.id = :id`,
            parametros,
        );

        const lugar = linha ?? null;

        return lugar;
    }

    async recuperarLugarPorItem(
        dto: QuadroLugarInternoPorItemRecuperarDto,
    ): Promise<QuadroLugarInternoRecuperadoDto | null> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            itemId: dto.itemId,
            trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO,
        };

        const [linha] = await this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
            `${SELECAO_LUGARES}
             AND quadro_lugar.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro
             AND quadro_lugar.${COLUNA_ITEM[dto.tipoItem]} = :itemId`,
            parametros,
        );

        const lugar = linha ?? null;

        return lugar;
    }

    /** Lugares de um item nos dois quadros, com o item presente. */
    async listarLugaresDoItem(dto: QuadroItemInternoListarDto): Promise<QuadroLugarInternoRecuperadoDto[]> {
        const parametros = {
            itemId: dto.itemId,
            trechoMaximo: QUADRO_DOCUMENTO_TRECHO_MAXIMO,
        };

        const lugares = await this.executarConsulta<QuadroLugarInternoRecuperadoDto>(
            `${SELECAO_LUGARES} AND quadro_lugar.${COLUNA_ITEM[dto.tipoItem]} = :itemId`,
            parametros,
        );

        return lugares;
    }

    /**
     * Insere o lugar. Devolve `null` quando o item já tem um lugar ativo naquele quadro, inclusive na
     * corrida entre dois pedidos, que o índice único resolve.
     */
    async criarLugar(dto: QuadroLugarInternoCriarDto): Promise<number | null> {
        const parametros = {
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
        };

        const [linha] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO quadro_lugar
               (campanha_id, tipo_quadro_id, tipo_quadro_item_id, quadro_nota_id, documento_id,
                pagina_caderno_id, quadro_categoria_id, posicao_x, posicao_y, largura, rotacao,
                usuario_autor_id, created_date, updated_date, is_deleted)
             SELECT :campanhaId,
                    ${montarIdTipo("tipo_quadro", "quadro")},
                    ${montarIdTipo("tipo_quadro_item", "tipoItem")},
                    :notaId::integer, :documentoId::integer, :paginaId::integer, :categoriaId::integer,
                    :posicaoX, :posicaoY, :largura, :rotacao,
                    :usuarioAutorId, NOW(), NOW(), false
             ON CONFLICT DO NOTHING
             RETURNING id`,
            parametros,
        );

        const id = linha?.id ?? null;

        return id;
    }

    async alterarPosicaoLugar(dto: QuadroLugarPosicaoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        await this.executarComando(
            `UPDATE quadro_lugar
             SET posicao_x = :posicaoX, posicao_y = :posicaoY, updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    async alterarCategoriaLugar(dto: QuadroLugarCategoriaAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            categoriaId: dto.categoriaId,
        };

        await this.executarComando(
            `UPDATE quadro_lugar
             SET quadro_categoria_id = :categoriaId::integer, updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    async alterarQuandoLugar(dto: QuadroLugarInternoQuandoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            quandoAno: dto.quandoAno,
            quandoMes: dto.quandoMes,
            quandoDia: dto.quandoDia,
            quandoMinuto: dto.quandoMinuto,
            linhaZonaId: dto.linhaZonaId,
        };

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
            parametros,
        );
    }

    async removerLugar(dto: QuadroLugarRemoverDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    /** Exclusão lógica de todos os lugares de um item, e dos fios deles, nos dois quadros. */
    async excluirLugaresDoItem(dto: QuadroItemInternoListarDto): Promise<void> {
        // `ANY (ARRAY(...))` acha os lugares primeiro e usa o índice de cada ponta do fio; com `EXISTS`
        // ou `IN`, o Postgres lê os fios de todas as campanhas.
        const coluna = COLUNA_ITEM[dto.tipoItem];
        const lugaresDoItem = `ARRAY(SELECT quadro_lugar.id FROM quadro_lugar
               WHERE quadro_lugar.${coluna} = :itemId AND quadro_lugar.is_deleted = false)`;
        const parametros = {
            itemId: dto.itemId,
        };

        // Primeiro os fios, depois os lugares.
        await this.executarComando(
            `UPDATE quadro_fio SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE is_deleted = false
               AND (quadro_lugar_origem_id = ANY (${lugaresDoItem})
                 OR quadro_lugar_destino_id = ANY (${lugaresDoItem}))`,
            parametros,
        );
        await this.executarComando(
            `UPDATE quadro_lugar SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE ${coluna} = :itemId AND is_deleted = false`,
            parametros,
        );
    }

    // ── Notas ──────────────────────────────────────────────────────────────────

    async recuperarNota(dto: QuadroNotaRecuperarDto): Promise<QuadroNotaInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [linha] = await this.executarConsulta<QuadroNotaInternoRecuperadaDto>(
            `${SELECAO_NOTAS} AND quadro_nota.id = :id`,
            parametros,
        );

        const nota = linha ?? null;

        return nota;
    }

    /** Notas nascidas no quadro que não têm lugar ativo nele. */
    async listarNotasSoltas(dto: QuadroInternoListarDto): Promise<QuadroNotaInternoRecuperadaDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const notas = await this.executarConsulta<QuadroNotaInternoRecuperadaDto>(
            `${SELECAO_NOTAS}
             AND quadro_nota.campanha_id = :campanhaId
             AND tipo_quadro.codigo = :quadro
             AND NOT EXISTS (
               SELECT 1 FROM quadro_lugar
               WHERE quadro_lugar.quadro_nota_id = quadro_nota.id
                 AND quadro_lugar.tipo_quadro_id = quadro_nota.tipo_quadro_id
                 AND quadro_lugar.is_deleted = false)
             ORDER BY quadro_nota.updated_date DESC, quadro_nota.id DESC`,
            parametros,
        );

        return notas;
    }

    async criarNota(dto: QuadroNotaInternoCriarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: dto.usuarioAutorId,
            quadroOrigem: dto.quadroOrigem,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            privado: dto.privado,
        };

        const [linha] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO quadro_nota
               (campanha_id, usuario_autor_id, tipo_quadro_id, titulo, conteudo_markdown, privado,
                created_date, updated_date, is_deleted)
             SELECT :campanhaId, :usuarioAutorId,
                    ${montarIdTipo("tipo_quadro", "quadroOrigem")},
                    :titulo, :conteudoMarkdown, :privado,
                    NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );

        const id = linha.id;

        return id;
    }

    /**
     * Só o autor muda `privado`, e quem não é autor não grava numa nota que virou privada: as duas
     * condições vão no próprio `UPDATE`, porque a leitura da service pode estar velha. Devolve `false`
     * quando nada foi gravado.
     */
    async alterarNota(dto: QuadroNotaInternoAlterarDto): Promise<boolean> {
        const parametros = {
            id: dto.id,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            privado: dto.privado,
            usuarioEditorId: dto.usuarioEditorId,
        };

        const alteradas = await this.executarComando(
            `UPDATE quadro_nota
             SET titulo = :titulo, conteudo_markdown = :conteudoMarkdown,
                 privado = CASE WHEN usuario_autor_id = :usuarioEditorId THEN :privado::boolean
                                ELSE privado END,
                 updated_date = NOW()
             WHERE id = :id AND is_deleted = false
               AND (usuario_autor_id = :usuarioEditorId OR privado = false)`,
            parametros,
        );

        const gravou = alteradas > 0;

        return gravou;
    }

    async excluirNota(dto: QuadroNotaExcluirDto): Promise<void> {
        const parametros = {
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE quadro_nota
             SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    // ── Páginas ────────────────────────────────────────────────────────────────

    async recuperarPagina(dto: QuadroPaginaInternoRecuperarDto): Promise<QuadroPaginaInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [linha] = await this.executarConsulta<QuadroPaginaInternoRecuperadaDto>(
            `${SELECAO_PAGINAS} WHERE pagina.id = :id`,
            parametros,
        );

        const pagina = linha ?? null;

        return pagina;
    }

    /** Páginas que moram no quadro e não têm lugar ativo nele. */
    async listarPaginasSoltas(dto: QuadroInternoListarDto): Promise<QuadroPaginaInternoRecuperadaDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const paginas = await this.executarConsulta<QuadroPaginaInternoRecuperadaDto>(
            `${SELECAO_PAGINAS}
             WHERE pagina."campanhaId" = :campanhaId
               AND pagina."quadroOrigem" = :quadro
               AND NOT EXISTS (
                 SELECT 1 FROM quadro_lugar
                 WHERE quadro_lugar.pagina_caderno_id = pagina.id
                   AND quadro_lugar.tipo_quadro_id = ${montarIdTipo("tipo_quadro", "quadro")}
                   AND quadro_lugar.is_deleted = false)
             ORDER BY pagina."updatedDate" DESC, pagina.id DESC`,
            parametros,
        );

        return paginas;
    }

    // ── Fios ───────────────────────────────────────────────────────────────────

    async listarFios(dto: QuadroInternoListarDto): Promise<QuadroFioInternoRecuperadoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const fios = await this.executarConsulta<QuadroFioInternoRecuperadoDto>(
            `${SELECAO_FIOS}
             AND quadro_fio.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro
             ORDER BY quadro_fio.id ASC`,
            parametros,
        );

        return fios;
    }

    async recuperarFio(dto: QuadroFioRecuperarDto): Promise<QuadroFioInternoRecuperadoDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [linha] = await this.executarConsulta<QuadroFioInternoRecuperadoDto>(
            `${SELECAO_FIOS} AND quadro_fio.id = :id`,
            parametros,
        );

        const fio = linha ?? null;

        return fio;
    }

    /** Fios que tocam um lugar, em qualquer ponta. */
    async listarFiosDoLugar(dto: QuadroLugarFiosListarDto): Promise<QuadroFioInternoRecuperadoDto[]> {
        const parametros = {
            lugarId: dto.lugarId,
        };

        const fios = await this.executarConsulta<QuadroFioInternoRecuperadoDto>(
            `${SELECAO_FIOS}
             AND (quadro_fio.quadro_lugar_origem_id = :lugarId
               OR quadro_fio.quadro_lugar_destino_id = :lugarId)`,
            parametros,
        );

        return fios;
    }

    async criarFio(dto: QuadroFioInternoCriarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            lugarOrigemId: dto.lugarOrigemId,
            lugarDestinoId: dto.lugarDestinoId,
            rotulo: dto.rotulo,
            duvida: dto.duvida,
            ancoraOrigem: dto.ancoraOrigem ? JSON.stringify(dto.ancoraOrigem) : null,
        };

        const [linha] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO quadro_fio
               (campanha_id, tipo_quadro_id, quadro_lugar_origem_id, quadro_lugar_destino_id, rotulo,
                duvida, ancora_origem, ancora_destino, created_date, updated_date, is_deleted)
             SELECT :campanhaId,
                    ${montarIdTipo("tipo_quadro", "quadro")},
                    :lugarOrigemId, :lugarDestinoId, :rotulo, :duvida, CAST(:ancoraOrigem AS JSONB), NULL,
                    NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );

        const id = linha.id;

        return id;
    }

    async alterarFio(dto: QuadroFioInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            rotulo: dto.rotulo,
            duvida: dto.duvida,
            ancoraOrigem: dto.ancoraOrigem ? JSON.stringify(dto.ancoraOrigem) : null,
        };

        await this.executarComando(
            `UPDATE quadro_fio
             SET rotulo = :rotulo, duvida = :duvida,
                 ancora_origem = COALESCE(CAST(:ancoraOrigem AS JSONB), ancora_origem),
                 updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    async alterarAncoraDoFio(dto: QuadroFioAncoraInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            ancoraOrigem: JSON.stringify(dto.ancoraOrigem),
        };

        await this.executarComando(
            `UPDATE quadro_fio SET ancora_origem = CAST(:ancoraOrigem AS JSONB), updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    async excluirFio(dto: QuadroFioExcluirDto): Promise<void> {
        const parametros = {
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE quadro_fio SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /** Exclusão lógica dos fios que tocam um lugar. */
    async excluirFiosDoLugar(dto: QuadroLugarFiosExcluirDto): Promise<void> {
        const parametros = {
            lugarId: dto.lugarId,
        };

        await this.executarComando(
            `UPDATE quadro_fio SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE (quadro_lugar_origem_id = :lugarId OR quadro_lugar_destino_id = :lugarId)
               AND is_deleted = false`,
            parametros,
        );
    }

    // ── Zonas ──────────────────────────────────────────────────────────────────

    async listarZonas(dto: QuadroInternoListarDto): Promise<QuadroZonaInternoRecuperadaDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const zonas = await this.executarConsulta<QuadroZonaInternoRecuperadaDto>(
            `${SELECAO_ZONAS}
             AND quadro_zona.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro
             ORDER BY quadro_zona.id ASC`,
            parametros,
        );

        return zonas;
    }

    async recuperarZona(dto: QuadroZonaRecuperarDto): Promise<QuadroZonaInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [linha] = await this.executarConsulta<QuadroZonaInternoRecuperadaDto>(
            `${SELECAO_ZONAS} AND quadro_zona.id = :id`,
            parametros,
        );

        const zona = linha ?? null;

        return zona;
    }

    async criarZona(dto: QuadroZonaInternoCriarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            tipo: dto.tipo,
            nome: dto.nome,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            largura: dto.largura,
        };

        const [linha] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO quadro_zona
               (campanha_id, tipo_quadro_id, tipo_quadro_zona_id, nome, posicao_x, posicao_y, largura,
                created_date, updated_date, is_deleted)
             SELECT :campanhaId,
                    ${montarIdTipo("tipo_quadro", "quadro")},
                    ${montarIdTipo("tipo_quadro_zona", "tipo")},
                    :nome, :posicaoX, :posicaoY, :largura::integer,
                    NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );

        const id = linha.id;

        return id;
    }

    async alterarZona(dto: QuadroZonaAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            nome: dto.nome,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            largura: dto.largura ?? null,
        };

        await this.executarComando(
            `UPDATE quadro_zona
             SET nome = :nome, posicao_x = :posicaoX, posicao_y = :posicaoY,
                 largura = :largura::integer, updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /** Os itens da zona excluída saem da linha e mantêm o "Quando". */
    async excluirZona(dto: QuadroZonaExcluirDto): Promise<void> {
        const parametros = {
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE quadro_lugar SET quadro_zona_linha_id = NULL, updated_date = NOW()
             WHERE quadro_zona_linha_id = :id AND is_deleted = false`,
            parametros,
        );
        await this.executarComando(
            `UPDATE quadro_zona SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    // ── Categorias ─────────────────────────────────────────────────────────────

    async listarCategorias(dto: QuadroInternoListarDto): Promise<QuadroCategoriaInternoRecuperadaDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const categorias = await this.executarConsulta<QuadroCategoriaInternoRecuperadaDto>(
            `${SELECAO_CATEGORIAS}
             AND quadro_categoria.campanha_id = :campanhaId AND tipo_quadro.codigo = :quadro
             ORDER BY quadro_categoria.ordem ASC, quadro_categoria.id ASC`,
            parametros,
        );

        return categorias;
    }

    async recuperarCategoria(dto: QuadroCategoriaRecuperarDto): Promise<QuadroCategoriaInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [linha] = await this.executarConsulta<QuadroCategoriaInternoRecuperadaDto>(
            `${SELECAO_CATEGORIAS} AND quadro_categoria.id = :id`,
            parametros,
        );

        const categoria = linha ?? null;

        return categoria;
    }

    /** Cria no fim da lista do quadro. */
    async criarCategoria(dto: QuadroCategoriaInternoCriarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            cor: dto.cor,
            nome: dto.nome,
        };

        const [linha] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO quadro_categoria
               (campanha_id, tipo_quadro_id, tipo_quadro_categoria_cor_id, nome, ordem,
                created_date, updated_date, is_deleted)
             SELECT :campanhaId,
                    ${montarIdTipo("tipo_quadro", "quadro")},
                    ${montarIdTipo("tipo_quadro_categoria_cor", "cor")},
                    :nome,
                    (SELECT COALESCE(MAX(categoria_ordem.ordem), 0) + 1
                     FROM quadro_categoria AS categoria_ordem
                     WHERE categoria_ordem.campanha_id = :campanhaId
                       AND categoria_ordem.tipo_quadro_id = ${montarIdTipo("tipo_quadro", "quadro")}
                       AND categoria_ordem.is_deleted = false),
                    NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );

        const id = linha.id;

        return id;
    }

    async alterarCategoria(dto: QuadroCategoriaAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            nome: dto.nome,
            cor: dto.cor,
        };

        await this.executarComando(
            `UPDATE quadro_categoria
             SET nome = :nome,
                 tipo_quadro_categoria_cor_id = ${montarIdTipo("tipo_quadro_categoria_cor", "cor")},
                 updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /** Exclui a categoria e deixa os lugares dela sem categoria. */
    async excluirCategoria(dto: QuadroCategoriaExcluirDto): Promise<void> {
        const parametros = {
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE quadro_lugar SET quadro_categoria_id = NULL, updated_date = NOW()
             WHERE quadro_categoria_id = :id AND is_deleted = false`,
            parametros,
        );
        await this.executarComando(
            `UPDATE quadro_categoria SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    // ── Limites ────────────────────────────────────────────────────────────────

    /** Trava o quadro até o fim da transação, para a colocação automática não correr em paralelo. */
    async travarQuadro(dto: QuadroTravarDto): Promise<void> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        await this.executarConsulta(
            `SELECT pg_advisory_xact_lock(:campanhaId, ${montarIdTipo("tipo_quadro", "quadro")})`,
            parametros,
        );
    }

    async contar(dto: QuadroRecursoContarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const [linha] = await this.executarConsulta<{ total: string }>(
            `SELECT COUNT(*) AS total
             FROM ${TABELA_RECURSO[dto.recurso]}
             WHERE campanha_id = :campanhaId
               AND tipo_quadro_id = ${montarIdTipo("tipo_quadro", "quadro")}
               AND is_deleted = false`,
            parametros,
        );

        const total = Number(linha?.total ?? 0);

        return total;
    }
}
