import type {
    CalendarioAlvoInternoRecuperadoDto,
    CalendarioAlvoInternoRecuperarDto,
    CalendarioAnexoExcluirDto,
    CalendarioAnexoInternoExistirDto,
    CalendarioAnexoInternoPaginaDto,
    CalendarioAnexoPaginaVisibilidadeDto,
    CalendarioAnexoInternoRecuperarDto,
    CalendarioEventoAnexosInternoExcluirDto,
    CalendarioAnexoInternoContarDto,
    CalendarioAnexoInternoCriarDto,
    CalendarioAnexoInternoListarDto,
    CalendarioAnexoInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/calendario';
import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import { BaseRepository } from '../../../core/base/base.repository';
import { KNEX_CONNECTION } from '../../../database/database.provider';

/**
 * Colunas de `calendario_anexo` com o que a service precisa para decidir a visibilidade do alvo. O
 * alvo apagado (soft delete) não entra: o anexo some da resposta em vez de aparecer bloqueado.
 */
const SELECAO_ANEXO = `SELECT calendario_anexo.id,
              calendario_anexo.campanha_id AS "campanhaId",
              calendario_anexo.usuario_autor_id AS "usuarioAutorId",
              tipo_calendario_anexo.codigo AS "tipo",
              calendario_anexo.calendario_evento_id AS "eventoId",
              to_char(calendario_anexo.anexo_data, 'YYYY-MM-DD') AS "anexoData",
              calendario_anexo.documento_id AS "documentoId",
              calendario_anexo.pagina_caderno_id AS "paginaCadernoId",
              COALESCE(documento.titulo, pagina_caderno.titulo) AS "alvoTitulo",
              documento.revelado AS "documentoRevelado",
              tipo_pagina_caderno.codigo AS "paginaTipo",
              pagina_caderno.usuario_autor_id AS "paginaAutorId",
              usuario_pagina.nome AS "paginaAutorNome"
       FROM calendario_anexo
       INNER JOIN tipo_calendario_anexo
         ON tipo_calendario_anexo.id = calendario_anexo.tipo_calendario_anexo_id
        AND tipo_calendario_anexo.is_deleted = false
       LEFT JOIN documento
         ON documento.id = calendario_anexo.documento_id AND documento.is_deleted = false
       LEFT JOIN pagina_caderno
         ON pagina_caderno.id = calendario_anexo.pagina_caderno_id
        AND pagina_caderno.is_deleted = false
       LEFT JOIN tipo_pagina_caderno
         ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
        AND tipo_pagina_caderno.is_deleted = false
       LEFT JOIN usuario usuario_pagina
         ON usuario_pagina.id = pagina_caderno.usuario_autor_id
        AND usuario_pagina.is_deleted = false`;

const ALVO_EXISTE = `(documento.id IS NOT NULL OR pagina_caderno.id IS NOT NULL)`;

/** Repositório dos anexos do calendário — SQL bruto only. */
@Injectable()
export class CalendarioAnexoRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, 'calendario_anexo');
    }

    /** Anexos presos a dias da janela ou a qualquer um dos acontecimentos informados. */
    async listarAnexos(
        dto: CalendarioAnexoInternoListarDto,
    ): Promise<CalendarioAnexoInternoRecuperadoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            eventoIds: dto.eventoIds,
        };

        const anexos = await this.executarConsulta<CalendarioAnexoInternoRecuperadoDto>(
            `${SELECAO_ANEXO}
       WHERE calendario_anexo.campanha_id = :campanhaId
         AND calendario_anexo.is_deleted = false
         AND ${ALVO_EXISTE}
         AND (
           (calendario_anexo.anexo_data BETWEEN CAST(:inicioData AS DATE) AND CAST(:fimData AS DATE))
           OR calendario_anexo.calendario_evento_id = ANY(CAST(:eventoIds AS INTEGER[]))
         )
       ORDER BY calendario_anexo.created_date, calendario_anexo.id`,
            parametros,
        );

        return anexos;
    }

    async recuperarAnexo(
        dto: CalendarioAnexoInternoRecuperarDto,
    ): Promise<CalendarioAnexoInternoRecuperadoDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [encontrado] = await this.executarConsulta<CalendarioAnexoInternoRecuperadoDto>(
            `${SELECAO_ANEXO}
       WHERE calendario_anexo.id = :id AND calendario_anexo.is_deleted = false`,
            parametros,
        );

        const anexo = encontrado ?? null;

        return anexo;
    }

    async criarAnexo(dto: CalendarioAnexoInternoCriarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: dto.usuarioAutorId,
            tipo: dto.tipo,
            eventoId: dto.eventoId,
            anexoData: dto.anexoData,
            documentoId: dto.documentoId,
            paginaCadernoId: dto.paginaCadernoId,
        };

        const [anexo] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO calendario_anexo
         (campanha_id, usuario_autor_id, tipo_calendario_anexo_id, calendario_evento_id,
          anexo_data, documento_id, pagina_caderno_id, created_date, updated_date, is_deleted)
       SELECT :campanhaId, :usuarioAutorId, tipo_calendario_anexo.id, :eventoId,
              CAST(:anexoData AS DATE), :documentoId, :paginaCadernoId, NOW(), NOW(), false
       FROM tipo_calendario_anexo
       WHERE tipo_calendario_anexo.codigo = :tipo AND tipo_calendario_anexo.is_deleted = false
       RETURNING id`,
            parametros,
        );

        const { id } = anexo;

        return id;
    }

    async excluirAnexo(dto: CalendarioAnexoExcluirDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    /** Remove (soft) os anexos presos a um acontecimento excluído. */
    async excluirAnexosDoEvento(dto: CalendarioEventoAnexosInternoExcluirDto): Promise<void> {
        const parametros = {
            eventoId: dto.eventoId,
        };

        await this.executarComando(
            `UPDATE calendario_anexo
       SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE calendario_anexo.calendario_evento_id = :eventoId
         AND calendario_anexo.is_deleted = false`,
            parametros,
        );
    }

    /** Anexos ativos no lugar (dia ou acontecimento) cujo alvo ainda existe, para o teto de 20. */
    async contarAnexosDoLugar(dto: CalendarioAnexoInternoContarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
            eventoId: dto.eventoId,
            anexoData: dto.anexoData,
        };

        const [linha] = await this.executarConsulta<{ total: string }>(
            `SELECT COUNT(*) AS total
       FROM calendario_anexo
       LEFT JOIN documento
         ON documento.id = calendario_anexo.documento_id AND documento.is_deleted = false
       LEFT JOIN pagina_caderno
         ON pagina_caderno.id = calendario_anexo.pagina_caderno_id
        AND pagina_caderno.is_deleted = false
       WHERE calendario_anexo.campanha_id = :campanhaId
         AND calendario_anexo.is_deleted = false
         AND ${ALVO_EXISTE}
         AND (
           (CAST(:eventoId AS INTEGER) IS NOT NULL AND calendario_anexo.calendario_evento_id = :eventoId)
           OR (CAST(:anexoData AS DATE) IS NOT NULL AND calendario_anexo.anexo_data = :anexoData)
         )`,
            parametros,
        );

        const total = Number(linha.total);

        return total;
    }

    /** Onde os anexos ativos de uma página aparecem (dia/acontecimento visível e/ou acontecimento oculto). */
    async recuperarVisibilidadeDaPagina(
        dto: CalendarioAnexoInternoPaginaDto,
    ): Promise<CalendarioAnexoPaginaVisibilidadeDto> {
        const parametros = {
            paginaCadernoId: dto.paginaCadernoId,
        };

        const [linha] = await this.executarConsulta<CalendarioAnexoPaginaVisibilidadeDto>(
            `SELECT COALESCE(BOOL_OR(calendario_evento.id IS NULL OR calendario_evento.oculto = false), false) AS "publico",
              COALESCE(BOOL_OR(calendario_evento.oculto = true), false) AS "oculto"
         FROM calendario_anexo
         LEFT JOIN calendario_evento
           ON calendario_evento.id = calendario_anexo.calendario_evento_id
          AND calendario_evento.is_deleted = false
        WHERE calendario_anexo.pagina_caderno_id = :paginaCadernoId
          AND calendario_anexo.is_deleted = false`,
            parametros,
        );

        return linha;
    }

    /** O mesmo alvo já está preso ao mesmo lugar? */
    async existeAnexoDoLugar(dto: CalendarioAnexoInternoExistirDto): Promise<boolean> {
        const parametros = {
            campanhaId: dto.campanhaId,
            eventoId: dto.eventoId,
            anexoData: dto.anexoData,
            documentoId: dto.documentoId,
            paginaCadernoId: dto.paginaCadernoId,
        };

        const [linha] = await this.executarConsulta<{ existe: boolean }>(
            `SELECT EXISTS (
         SELECT 1 FROM calendario_anexo
         WHERE calendario_anexo.campanha_id = :campanhaId
           AND calendario_anexo.is_deleted = false
           AND calendario_anexo.calendario_evento_id IS NOT DISTINCT FROM CAST(:eventoId AS INTEGER)
           AND calendario_anexo.anexo_data IS NOT DISTINCT FROM CAST(:anexoData AS DATE)
           AND calendario_anexo.documento_id IS NOT DISTINCT FROM CAST(:documentoId AS INTEGER)
           AND calendario_anexo.pagina_caderno_id IS NOT DISTINCT FROM CAST(:paginaCadernoId AS INTEGER)
       ) AS existe`,
            parametros,
        );

        const { existe } = linha;

        return existe;
    }

    /**
     * Alvo (documento ou página) como persistido, só para decidir se quem atrela pode abri-lo. `null`
     * quando não existe, está apagado ou é de outra campanha.
     */
    async recuperarAlvo(
        dto: CalendarioAlvoInternoRecuperarDto,
    ): Promise<CalendarioAlvoInternoRecuperadoDto | null> {
        const parametros = {
            campanhaId: dto.campanhaId,
            documentoId: dto.documentoId,
            paginaCadernoId: dto.paginaCadernoId,
        };

        const [encontrado] = await this.executarConsulta<CalendarioAlvoInternoRecuperadoDto>(
            `SELECT CAST(:campanhaId AS INTEGER) AS "campanhaId",
              documento.id AS "documentoId",
              pagina_caderno.id AS "paginaCadernoId",
              COALESCE(documento.titulo, pagina_caderno.titulo) AS "alvoTitulo",
              documento.revelado AS "documentoRevelado",
              tipo_pagina_caderno.codigo AS "paginaTipo",
              pagina_caderno.usuario_autor_id AS "paginaAutorId",
              usuario_pagina.nome AS "paginaAutorNome"
       FROM (SELECT 1) AS base
       LEFT JOIN documento
         ON documento.id = CAST(:documentoId AS INTEGER)
        AND documento.campanha_id = :campanhaId AND documento.is_deleted = false
       LEFT JOIN pagina_caderno
         ON pagina_caderno.id = CAST(:paginaCadernoId AS INTEGER)
        AND pagina_caderno.campanha_id = :campanhaId AND pagina_caderno.is_deleted = false
       LEFT JOIN tipo_pagina_caderno
         ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
        AND tipo_pagina_caderno.is_deleted = false
       LEFT JOIN usuario usuario_pagina
         ON usuario_pagina.id = pagina_caderno.usuario_autor_id
        AND usuario_pagina.is_deleted = false
       WHERE documento.id IS NOT NULL OR pagina_caderno.id IS NOT NULL`,
            parametros,
        );

        const alvo = encontrado ?? null;

        return alvo;
    }
}
