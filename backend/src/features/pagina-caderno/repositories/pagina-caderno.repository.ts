import { Inject, Injectable } from "@nestjs/common";
import type {
    BuscaCampanhaInternoDto,
    BuscaCampanhaResultadoDto,
    PaginaCadernoEsquadraoInternoAlterarDto,
    PaginaCadernoEsquadraoInternoCriarDto,
    PaginaCadernoEsquadraoRecuperarDto,
    PaginaCadernoExcluirDto,
    PaginaCadernoInternoAlterarDto,
    PaginaCadernoInternoCompartilharDto,
    PaginaCadernoInternoCriarDto,
    PaginaCadernoInternoListarDto,
    PaginaCadernoInternoPrivarDto,
    PaginaCadernoInternoRecuperadaDto,
    PaginaCadernoListarDto,
    PaginaCadernoRecuperarDto,
    PaginaCadernoResumoDto,
} from "@contratados-rpg/shared/dtos/pagina-caderno";
import { BuscaCampanhaFonteEnum, DirecaoEnum, TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import type { Knex } from "knex";
import { BaseRepository, type ParametrosConsultaPaginada } from "../../../core/base/base.repository";
import { consultaBusca, parametrosBusca, relevanciaBusca } from "../../../core/search";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/** Data com microssegundos: é a versão que o cliente devolve para alterar. */
function montarDataTexto(alias: string, coluna: string): string {
    const dataTexto = `to_char(${alias}.${coluna} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

    return dataTexto;
}

/** Colunas de uma página com autor. `alias` é a tabela ou o CTE que a traz. */
function montarColunasPagina(alias: string): string {
    const colunas = `${alias}.id, ${alias}.campanha_id AS "campanhaId",
            ${alias}.usuario_autor_id AS "usuarioAutorId", usuario.nome AS "autorNome",
            tipo_pagina_caderno.codigo AS tipo,
            ${alias}.titulo, ${alias}.conteudo_markdown AS "conteudoMarkdown",
            ${alias}.estado_colaborativo AS "estadoColaborativo",
            ${montarDataTexto(alias, "created_date")} AS "createdDate",
            ${montarDataTexto(alias, "updated_date")} AS "updatedDate"`;

    return colunas;
}

/** Colunas de uma página do esquadrão, que não tem autor. */
function montarColunasEsquadrao(alias: string): string {
    const colunas = `${alias}.id, ${alias}.campanha_id AS "campanhaId",
            NULL::integer AS "usuarioAutorId", NULL::varchar AS "autorNome",
            tipo_pagina_caderno.codigo AS tipo, ${alias}.titulo,
            ${alias}.conteudo_markdown AS "conteudoMarkdown",
            ${alias}.estado_colaborativo AS "estadoColaborativo",
            ${montarDataTexto(alias, "created_date")} AS "createdDate",
            ${montarDataTexto(alias, "updated_date")} AS "updatedDate"`;

    return colunas;
}

/** Só aparece a página de quem continua membro ativo da campanha. */
function montarJuncoesAutor(alias: string): string {
    const juncoes = `INNER JOIN campanha
              ON campanha.id = ${alias}.campanha_id
             AND campanha.is_deleted = false
            INNER JOIN usuario
              ON usuario.id = ${alias}.usuario_autor_id
             AND usuario.is_deleted = false
            INNER JOIN tipo_pagina_caderno
              ON tipo_pagina_caderno.id = ${alias}.tipo_pagina_caderno_id
             AND tipo_pagina_caderno.is_deleted = false
            INNER JOIN campanha_membro
              ON campanha_membro.campanha_id = ${alias}.campanha_id
             AND campanha_membro.usuario_id = ${alias}.usuario_autor_id
             AND campanha_membro.is_deleted = false`;

    return juncoes;
}

/** As anotações na 4.1.4 ficam em `anotacoes`; na 5.0.0, em `textos.anotacoes`. */
const ANOTACOES_FICHA = "COALESCE(ficha.dados->>'anotacoes', ficha.dados->'textos'->>'anotacoes', '')";

const VETOR_BUSCA_FICHA = `(setweight(
      to_tsvector('public.contratados_portugues'::regconfig, COALESCE(ficha.nome, '')),
      'A'
    ) || setweight(
      to_tsvector(
        'public.contratados_portugues'::regconfig,
        ${ANOTACOES_FICHA}
      ),
      'B'
    ))`;

const TRECHO_PAGINA = `ts_headline(
          'public.contratados_portugues'::regconfig,
          concat_ws(' ', pagina_caderno.titulo, pagina_caderno.conteudo_markdown),
          consulta.valor,
          'StartSel=⟦, StopSel=⟧, MaxWords=28, MinWords=12'
        ) AS trecho`;

const SELECAO_PAGINA = `SELECT 'PAGINA_CADERNO' AS tipo,
        pagina_caderno.id,
        pagina_caderno.titulo,
        ${TRECHO_PAGINA},
        usuario.nome AS "autorNome",
        NULL::varchar AS "fichaNome",
        pagina_caderno.updated_date AS "updatedDate",
        ${relevanciaBusca("pagina_caderno.busca")}
      FROM pagina_caderno
      CROSS JOIN consulta
      ${montarJuncoesAutor("pagina_caderno")}`;

const SELECAO_FICHA = `SELECT 'ANOTACAO_FICHA' AS tipo,
        ficha.id,
        ficha.nome AS titulo,
        ts_headline(
          'public.contratados_portugues'::regconfig,
          ${ANOTACOES_FICHA},
          consulta.valor,
          'StartSel=⟦, StopSel=⟧, MaxWords=28, MinWords=12'
        ) AS trecho,
        usuario.nome AS "autorNome",
        ficha.nome AS "fichaNome",
        ficha.updated_date AS "updatedDate",
        ${relevanciaBusca(VETOR_BUSCA_FICHA)}
      FROM ficha
      CROSS JOIN consulta
      INNER JOIN campanha
        ON campanha.id = ficha.campanha_id
       AND campanha.is_deleted = false
      INNER JOIN usuario
        ON usuario.id = ficha.usuario_id
       AND usuario.is_deleted = false`;

const RAMO_MEU_CADERNO = `${SELECAO_PAGINA}
      WHERE pagina_caderno.campanha_id = :campanhaId
        AND pagina_caderno.usuario_autor_id = :usuarioAtivoId
        AND tipo_pagina_caderno.codigo = 'PRIVADA'
        AND pagina_caderno.is_deleted = false
        AND pagina_caderno.busca @@ consulta.valor`;

const RAMO_CADERNOS_JOGADORES = `${SELECAO_PAGINA}
      INNER JOIN tipo_campanha_membro_papel
        ON tipo_campanha_membro_papel.id = campanha_membro.tipo_campanha_membro_papel_id
       AND tipo_campanha_membro_papel.is_deleted = false
      WHERE pagina_caderno.campanha_id = :campanhaId
        AND tipo_campanha_membro_papel.codigo = :papelJogador
        AND tipo_pagina_caderno.codigo = 'PRIVADA'
        AND pagina_caderno.is_deleted = false
        AND pagina_caderno.busca @@ consulta.valor`;

const RAMO_CADERNO_ESQUADRAO = `SELECT 'PAGINA_CADERNO' AS tipo,
        pagina_caderno.id,
        pagina_caderno.titulo,
        ${TRECHO_PAGINA},
        NULL::varchar AS "autorNome",
        NULL::varchar AS "fichaNome",
        pagina_caderno.updated_date AS "updatedDate",
        ${relevanciaBusca("pagina_caderno.busca")}
      FROM pagina_caderno
      CROSS JOIN consulta
      INNER JOIN campanha
        ON campanha.id = pagina_caderno.campanha_id
       AND campanha.is_deleted = false
      INNER JOIN tipo_pagina_caderno
        ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
       AND tipo_pagina_caderno.codigo = 'ESQUADRAO'
       AND tipo_pagina_caderno.is_deleted = false
      WHERE pagina_caderno.campanha_id = :campanhaId
        AND pagina_caderno.is_deleted = false
        AND pagina_caderno.busca @@ consulta.valor`;

const RAMO_MINHAS_FICHAS = `${SELECAO_FICHA}
      WHERE ficha.campanha_id = :campanhaId
        AND ficha.usuario_id = :usuarioAtivoId
        AND ficha.is_deleted = false
        AND btrim(${ANOTACOES_FICHA}) <> ''
        AND ${VETOR_BUSCA_FICHA} @@ consulta.valor`;

const RAMO_FICHAS_CAMPANHA = `${SELECAO_FICHA}
      WHERE ficha.campanha_id = :campanhaId
        AND ficha.is_deleted = false
        AND btrim(${ANOTACOES_FICHA}) <> ''
        AND ${VETOR_BUSCA_FICHA} @@ consulta.valor`;

/** A ordem em que os ramos entram na consulta, qualquer que seja a ordem pedida. */
const RAMOS_BUSCA: readonly { readonly fonte: BuscaCampanhaFonteEnum; readonly sql: string }[] = [
    {
        fonte: BuscaCampanhaFonteEnum.MEU_CADERNO,
        sql: RAMO_MEU_CADERNO,
    },
    {
        fonte: BuscaCampanhaFonteEnum.CADERNOS_JOGADORES,
        sql: RAMO_CADERNOS_JOGADORES,
    },
    {
        fonte: BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
        sql: RAMO_CADERNO_ESQUADRAO,
    },
    {
        fonte: BuscaCampanhaFonteEnum.MINHAS_FICHAS,
        sql: RAMO_MINHAS_FICHAS,
    },
    {
        fonte: BuscaCampanhaFonteEnum.FICHAS_CAMPANHA,
        sql: RAMO_FICHAS_CAMPANHA,
    },
];

const ORDEM_BUSCA = 'relevancia DESC, "updatedDate" DESC, id';

/** Persistência SQL das páginas; permissões e validações permanecem na service. */
@Injectable()
export class PaginaCadernoRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "pagina_caderno");
    }

    async criarPagina(dto: PaginaCadernoInternoCriarDto): Promise<PaginaCadernoInternoRecuperadaDto> {
        // Só nasce para quem é membro ativo; a leitura junta o nome do autor.
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: dto.usuarioAutorId,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const [paginaCriada] = await this.executarConsulta<PaginaCadernoInternoRecuperadaDto>(
            `WITH pagina_criada AS (
               INSERT INTO pagina_caderno
                 (campanha_id, usuario_autor_id, tipo_pagina_caderno_id, titulo, conteudo_markdown, busca,
                  created_date, updated_date, is_deleted)
               SELECT :campanhaId, :usuarioAutorId,
                      (SELECT id FROM tipo_pagina_caderno WHERE codigo = 'PRIVADA' AND is_deleted = false),
                      :titulo, :conteudoMarkdown, ''::tsvector,
                      NOW(), NOW(), false
               FROM campanha_membro
               INNER JOIN campanha
                 ON campanha.id = campanha_membro.campanha_id
                AND campanha.is_deleted = false
               INNER JOIN usuario
                 ON usuario.id = campanha_membro.usuario_id
                AND usuario.is_deleted = false
               WHERE campanha_membro.campanha_id = :campanhaId
                 AND campanha_membro.usuario_id = :usuarioAutorId
                 AND campanha_membro.is_deleted = false
               RETURNING *
             )
             SELECT ${montarColunasPagina("pagina_criada")}
             FROM pagina_criada
             ${montarJuncoesAutor("pagina_criada")}`,
            parametros,
        );

        return paginaCriada;
    }

    async listarPaginas(dto: PaginaCadernoInternoListarDto): Promise<PaginaCadernoResumoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: dto.usuarioAutorId,
        };

        const paginas = await this.executarConsulta<PaginaCadernoResumoDto>(
            `SELECT pagina_caderno.id, pagina_caderno.campanha_id AS "campanhaId",
                    pagina_caderno.usuario_autor_id AS "usuarioAutorId", usuario.nome AS "autorNome",
                    pagina_caderno.titulo,
                    ${montarDataTexto("pagina_caderno", "updated_date")} AS "updatedDate"
             FROM pagina_caderno
             ${montarJuncoesAutor("pagina_caderno")}
             WHERE pagina_caderno.campanha_id = :campanhaId
               AND pagina_caderno.usuario_autor_id = :usuarioAutorId
               AND tipo_pagina_caderno.codigo = 'PRIVADA'
               AND pagina_caderno.is_deleted = false
             ORDER BY pagina_caderno.updated_date DESC, pagina_caderno.id DESC`,
            parametros,
        );

        return paginas;
    }

    async recuperarPagina(dto: PaginaCadernoRecuperarDto): Promise<PaginaCadernoInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [paginaEncontrada] = await this.executarConsulta<PaginaCadernoInternoRecuperadaDto>(
            `SELECT ${montarColunasPagina("pagina_caderno")}
             FROM pagina_caderno
             ${montarJuncoesAutor("pagina_caderno")}
             WHERE pagina_caderno.id = :id
               AND pagina_caderno.is_deleted = false`,
            parametros,
        );

        const pagina = paginaEncontrada ?? null;

        return pagina;
    }

    async alterarPagina(dto: PaginaCadernoInternoAlterarDto): Promise<PaginaCadernoInternoRecuperadaDto | null> {
        // Só grava se ninguém mudou a página desde a versão que o cliente leu.
        const parametros = {
            id: dto.id,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            updatedDate: dto.updatedDate,
        };

        const [paginaAlterada] = await this.executarConsulta<PaginaCadernoInternoRecuperadaDto>(
            `WITH pagina_alterada AS (
               UPDATE pagina_caderno
               SET titulo = :titulo,
                   conteudo_markdown = :conteudoMarkdown,
                   updated_date = NOW()
               WHERE pagina_caderno.id = :id
                 AND pagina_caderno.updated_date = :updatedDate::timestamptz
                 AND pagina_caderno.is_deleted = false
                 AND pagina_caderno.tipo_pagina_caderno_id = (
                   SELECT id FROM tipo_pagina_caderno WHERE codigo = 'PRIVADA' AND is_deleted = false
                 )
                 AND EXISTS (
                   SELECT 1
                   FROM campanha_membro
                   INNER JOIN campanha
                     ON campanha.id = campanha_membro.campanha_id
                    AND campanha.is_deleted = false
                   INNER JOIN usuario
                     ON usuario.id = campanha_membro.usuario_id
                    AND usuario.is_deleted = false
                   WHERE campanha_membro.campanha_id = pagina_caderno.campanha_id
                     AND campanha_membro.usuario_id = pagina_caderno.usuario_autor_id
                     AND campanha_membro.is_deleted = false
                 )
               RETURNING *
             )
             SELECT ${montarColunasPagina("pagina_alterada")}
             FROM pagina_alterada
             ${montarJuncoesAutor("pagina_alterada")}`,
            parametros,
        );

        const pagina = paginaAlterada ?? null;

        return pagina;
    }

    async excluirPagina(dto: PaginaCadernoExcluirDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    async criarPaginaEsquadrao(
        dto: PaginaCadernoEsquadraoInternoCriarDto,
    ): Promise<PaginaCadernoInternoRecuperadaDto | null> {
        // A página do esquadrão não tem autor e nasce com o documento colaborativo.
        const parametros = {
            campanhaId: dto.campanhaId,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            estadoColaborativo: dto.estadoColaborativo,
        };

        const [paginaCriada] = await this.executarConsulta<PaginaCadernoInternoRecuperadaDto>(
            `WITH pagina_criada AS (
               INSERT INTO pagina_caderno
                 (campanha_id, usuario_autor_id, tipo_pagina_caderno_id, titulo, conteudo_markdown,
                  estado_colaborativo, busca, created_date, updated_date, is_deleted)
               SELECT :campanhaId, NULL,
                      (SELECT id FROM tipo_pagina_caderno WHERE codigo = 'ESQUADRAO' AND is_deleted = false),
                      :titulo, :conteudoMarkdown, :estadoColaborativo, ''::tsvector, NOW(), NOW(), false
               FROM campanha
               WHERE campanha.id = :campanhaId
                 AND campanha.is_deleted = false
               RETURNING *
             )
             SELECT ${montarColunasEsquadrao("pagina_criada")}
             FROM pagina_criada
             INNER JOIN tipo_pagina_caderno
               ON tipo_pagina_caderno.id = pagina_criada.tipo_pagina_caderno_id
              AND tipo_pagina_caderno.is_deleted = false`,
            parametros,
        );

        const pagina = paginaCriada ?? null;

        return pagina;
    }

    async listarPaginasEsquadrao(dto: PaginaCadernoListarDto): Promise<PaginaCadernoResumoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
        };

        const paginas = await this.executarConsulta<PaginaCadernoResumoDto>(
            `SELECT pagina_caderno.id, pagina_caderno.campanha_id AS "campanhaId",
                    NULL::integer AS "usuarioAutorId", NULL::varchar AS "autorNome",
                    tipo_pagina_caderno.codigo AS tipo, pagina_caderno.titulo,
                    ${montarDataTexto("pagina_caderno", "updated_date")} AS "updatedDate"
             FROM pagina_caderno
             INNER JOIN campanha
               ON campanha.id = pagina_caderno.campanha_id
              AND campanha.is_deleted = false
             INNER JOIN tipo_pagina_caderno
               ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
              AND tipo_pagina_caderno.codigo = 'ESQUADRAO'
              AND tipo_pagina_caderno.is_deleted = false
             WHERE pagina_caderno.campanha_id = :campanhaId
               AND pagina_caderno.is_deleted = false
             ORDER BY pagina_caderno.updated_date DESC, pagina_caderno.id DESC`,
            parametros,
        );

        return paginas;
    }

    async recuperarPaginaEsquadrao(
        dto: PaginaCadernoEsquadraoRecuperarDto,
    ): Promise<PaginaCadernoInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [paginaEncontrada] = await this.executarConsulta<PaginaCadernoInternoRecuperadaDto>(
            `SELECT ${montarColunasEsquadrao("pagina_caderno")}
             FROM pagina_caderno
             INNER JOIN campanha
               ON campanha.id = pagina_caderno.campanha_id
              AND campanha.is_deleted = false
             INNER JOIN tipo_pagina_caderno
               ON tipo_pagina_caderno.id = pagina_caderno.tipo_pagina_caderno_id
              AND tipo_pagina_caderno.codigo = 'ESQUADRAO'
              AND tipo_pagina_caderno.is_deleted = false
             WHERE pagina_caderno.id = :id
               AND pagina_caderno.is_deleted = false`,
            parametros,
        );

        const pagina = paginaEncontrada ?? null;

        return pagina;
    }

    async alterarPaginaEsquadrao(
        dto: PaginaCadernoEsquadraoInternoAlterarDto,
    ): Promise<PaginaCadernoInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            estadoColaborativo: dto.estadoColaborativo,
        };

        const [paginaAlterada] = await this.executarConsulta<PaginaCadernoInternoRecuperadaDto>(
            `WITH pagina_alterada AS (
               UPDATE pagina_caderno
               SET titulo = :titulo,
                   conteudo_markdown = :conteudoMarkdown,
                   estado_colaborativo = :estadoColaborativo,
                   updated_date = NOW()
               WHERE pagina_caderno.id = :id
                 AND pagina_caderno.is_deleted = false
                 AND pagina_caderno.tipo_pagina_caderno_id = (
                   SELECT id FROM tipo_pagina_caderno WHERE codigo = 'ESQUADRAO' AND is_deleted = false
                 )
               RETURNING *
             )
             SELECT ${montarColunasEsquadrao("pagina_alterada")}
             FROM pagina_alterada
             INNER JOIN tipo_pagina_caderno
               ON tipo_pagina_caderno.id = pagina_alterada.tipo_pagina_caderno_id
              AND tipo_pagina_caderno.is_deleted = false`,
            parametros,
        );

        const pagina = paginaAlterada ?? null;

        return pagina;
    }

    /**
     * Página do esquadrão vira privada de quem converte; o estado colaborativo sai e o texto fica.
     * Devolve `false` quando ela já não era do esquadrão.
     */
    async privarPagina(dto: PaginaCadernoInternoPrivarDto): Promise<boolean> {
        const parametros = {
            id: dto.id,
            usuarioAutorId: dto.usuarioAutorId,
        };

        const alteradas = await this.executarComando(
            `UPDATE pagina_caderno
             SET tipo_pagina_caderno_id = (
                   SELECT id FROM tipo_pagina_caderno WHERE codigo = 'PRIVADA' AND is_deleted = false),
                 usuario_autor_id = :usuarioAutorId,
                 estado_colaborativo = NULL,
                 updated_date = NOW()
             WHERE id = :id AND is_deleted = false AND estado_colaborativo IS NOT NULL`,
            parametros,
        );

        const privou = alteradas > 0;

        return privou;
    }

    /**
     * Página privada passa ao esquadrão, sem autor. `false` quando ela já não era privada ou mudou
     * desde a versão de que o estado foi montado.
     */
    async compartilharPagina(dto: PaginaCadernoInternoCompartilharDto): Promise<boolean> {
        const parametros = {
            id: dto.id,
            estadoColaborativo: dto.estadoColaborativo,
            updatedDate: dto.updatedDate,
        };

        const alteradas = await this.executarComando(
            `UPDATE pagina_caderno
             SET tipo_pagina_caderno_id = (
                   SELECT id FROM tipo_pagina_caderno WHERE codigo = 'ESQUADRAO' AND is_deleted = false),
                 usuario_autor_id = NULL,
                 estado_colaborativo = :estadoColaborativo,
                 updated_date = NOW()
             WHERE id = :id AND is_deleted = false AND estado_colaborativo IS NULL
               AND updated_date = :updatedDate::timestamptz`,
            parametros,
        );

        const compartilhou = alteradas > 0;

        return compartilhou;
    }

    async excluirPaginaEsquadrao(dto: PaginaCadernoExcluirDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    async buscarCampanha(dto: BuscaCampanhaInternoDto): Promise<PaginatedResult<BuscaCampanhaResultadoDto>> {
        // Um ramo por fonte pedida, todos com a mesma consulta textual.
        const ramos: string[] = [];

        for (const ramo of RAMOS_BUSCA) {
            if (dto.fontes.includes(ramo.fonte)) {
                ramos.push(ramo.sql);
            }
        }

        const consultaComum = `WITH ${consultaBusca()}, resultados AS (
      ${ramos.join("\nUNION ALL\n")}
    )`;
        const busca = parametrosBusca(dto.termo);
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioAtivoId: dto.usuarioAtivoId,
            termo: busca.termo,
            palavras: busca.palavras,
            papelJogador: TipoCampanhaMembroPapelEnum.JOGADOR,
        };

        // A página pedida, do mais relevante para o menos.
        const parametrosConsultaPaginada: ParametrosConsultaPaginada = {
            sqlSelect: `${consultaComum} SELECT * FROM resultados`,
            sqlContagem: `${consultaComum} SELECT COUNT(*) AS total FROM resultados`,
            parametrosSql: parametros,
            pagina: dto.pagina,
            itensPorPagina: dto.limite,
            ordenarPor: ORDEM_BUSCA,
            direcao: DirecaoEnum.DESC,
        };

        const resultados = await this.executarConsultaPaginada<BuscaCampanhaResultadoDto>(parametrosConsultaPaginada);

        return resultados;
    }
}
