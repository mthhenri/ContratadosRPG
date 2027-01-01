import type { Knex } from "knex";
import type { TipoLivroVersaoSituacaoEnum } from "@contratados-rpg/shared/enums";
import type {
    LivroAdministradorRecuperarDto,
    LivroAncoraRecuperacaoLinhaDto,
    LivroAncorasDesativarDto,
    LivroDesativarDto,
    LivroTituloOrdemAlterarDto,
    LivroPecaDto,
    LivroPecaGravarDto,
    LivroPecaIdentificadorConferirDto,
    LivroPecaRecuperacaoLinhaDto,
    LivroPecasDesativarDto,
    LivroPublicacaoGravarDto,
    LivroRecuperacaoAlvoDto,
    LivroRecuperacaoEstadoDto,
    LivroRecuperacaoEstadoRecuperarDto,
    LivroReviverDto,
    LivroVersaoRecuperacaoLinhaDto,
    LivroVersoesDesativarDto,
} from "@contratados-rpg/shared/dtos/livro";
import { BaseRepository } from "../../../core/base/base.repository";

/** SQL exclusivo da ferramenta local. Recuperação preserva o estado lógico ativo. */
export class ImportacaoPacoteRepository extends BaseRepository {
    constructor(conexao: Knex) {
        super(conexao, "livro");
    }

    async recuperarAdministrador(dto: LivroAdministradorRecuperarDto): Promise<{ id: number }[]> {
        const parametros = {
            usuarioId: dto.usuarioId,
        };

        const administradores = await this.executarConsulta<{ id: number }>(
            `SELECT usuario.id
       FROM usuario
       INNER JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id
         AND tipo_usuario.is_deleted = false
       WHERE usuario.id = :usuarioId AND usuario.is_deleted = false
         AND tipo_usuario.codigo = 'ADMIN'`,
            parametros,
        );

        return administradores;
    }

    async listarTipos(): Promise<{ id: number; codigo: LivroPecaDto["tipo"] }[]> {
        const tipos = await this.executarConsulta<{ id: number; codigo: LivroPecaDto["tipo"] }>("SELECT id, codigo FROM tipo_regra_peca WHERE is_deleted = false");

        return tipos;
    }

    async listarSituacoes(): Promise<{ id: number; codigo: TipoLivroVersaoSituacaoEnum }[]> {
        const situacoes = await this.executarConsulta<{ id: number; codigo: TipoLivroVersaoSituacaoEnum }>("SELECT id, codigo FROM tipo_livro_versao_situacao WHERE is_deleted = false");

        return situacoes;
    }

    async recuperarIdentidade(): Promise<Pick<LivroRecuperacaoAlvoDto, "sistemaIdentificador" | "bancoOid">[]> {
        const identidades = await this.executarConsulta<Pick<LivroRecuperacaoAlvoDto, "sistemaIdentificador" | "bancoOid">>(`SELECT (pg_control_system()).system_identifier::text AS "sistemaIdentificador",
                               pg_database.oid::int AS "bancoOid"
                        FROM pg_database
                        WHERE datname = current_database()`);

        return identidades;
    }

    async bloquearConjunto(): Promise<void> {
        // Uma trava só para as ferramentas, e as linhas dos dois livros.
        await this.executarConsulta("SELECT pg_advisory_xact_lock(183729, 1)");
        await this.executarConsulta(
            `SELECT livro.id
       FROM livro
       WHERE livro.codigo IN ('sistema', 'guia') AND livro.is_deleted = false
       ORDER BY livro.codigo
       FOR UPDATE`,
        );
    }

    async recuperarEstado(dto: LivroRecuperacaoEstadoRecuperarDto): Promise<LivroRecuperacaoEstadoDto[]> {
        const parametros = {
            codigo: dto.codigo,
        };

        const estados = await this.executarConsulta<LivroRecuperacaoEstadoDto>(
            `SELECT :codigo::text AS codigo, to_jsonb(livro) AS livro,
              COALESCE((
                SELECT jsonb_agg(to_jsonb(regra_peca) ORDER BY regra_peca.id)
                FROM regra_peca
                WHERE regra_peca.livro_id = livro.id AND regra_peca.is_deleted = false
              ), '[]'::jsonb) AS pecas,
              COALESCE((
                SELECT jsonb_agg(to_jsonb(regra_peca_ancora_antiga)
                                 ORDER BY regra_peca_ancora_antiga.id)
                FROM regra_peca_ancora_antiga
                WHERE regra_peca_ancora_antiga.livro_id = livro.id
                  AND regra_peca_ancora_antiga.is_deleted = false
              ), '[]'::jsonb) AS ancoras,
              COALESCE((
                SELECT jsonb_agg(to_jsonb(livro_versao) ORDER BY livro_versao.id)
                FROM livro_versao
                WHERE livro_versao.livro_id = livro.id AND livro_versao.is_deleted = false
              ), '[]'::jsonb) AS versoes
       FROM (SELECT 1) AS origem
       LEFT JOIN livro ON livro.codigo = :codigo AND livro.is_deleted = false`,
            parametros,
        );

        return estados;
    }

    async desativarAncoras(dto: LivroAncorasDesativarDto): Promise<number> {
        const parametros = {
            livroId: dto.livroId,
        };

        const desativadas = await this.executarComando(
            `UPDATE regra_peca_ancora_antiga
       SET is_deleted = true, deleted_date = NOW()
       WHERE livro_id = :livroId AND is_deleted = false`,
            parametros,
        );

        return desativadas;
    }

    async desativarPecas(dto: LivroPecasDesativarDto): Promise<number> {
        const parametros = {
            livroId: dto.livroId,
        };

        const desativadas = await this.executarComando(
            `UPDATE regra_peca
       SET is_deleted = true, deleted_date = NOW()
       WHERE livro_id = :livroId AND is_deleted = false`,
            parametros,
        );

        return desativadas;
    }

    async desativarVersoes(dto: LivroVersoesDesativarDto): Promise<number> {
        const parametros = {
            livroId: dto.livroId,
        };

        const desativadas = await this.executarComando(
            `UPDATE livro_versao
       SET is_deleted = true, deleted_date = NOW()
       WHERE livro_id = :livroId AND is_deleted = false`,
            parametros,
        );

        return desativadas;
    }

    async desativarLivro(dto: LivroDesativarDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    async alterarLivro(dto: LivroTituloOrdemAlterarDto): Promise<number> {
        const parametros = {
            id: dto.id,
            titulo: dto.titulo,
            ordem: dto.ordem,
        };

        const alterados = await this.executarComando(
            "UPDATE livro SET titulo = :titulo, ordem = :ordem WHERE id = :id AND is_deleted = false",
            parametros,
        );

        return alterados;
    }

    async reviverLivro(dto: LivroReviverDto): Promise<{ id: number; codigo: string; titulo: string; ordem: number }[]> {
        const parametros = {
            codigo: dto.codigo,
        };

        const revividos = await this.executarConsulta<{ id: number; codigo: string; titulo: string; ordem: number }>(
            `UPDATE livro SET is_deleted = false, deleted_date = NULL
      WHERE codigo = :codigo AND is_deleted = true RETURNING id, codigo, titulo, ordem`,
            parametros,
        );

        return revividos;
    }

    async recuperarIdentificador(dto: LivroPecaIdentificadorConferirDto): Promise<{ id: number; livro_id: number }[]> {
        const parametros = {
            identificador: dto.identificador,
        };

        const pecas = await this.executarConsulta<{ id: number; livro_id: number }>(
            "SELECT id, livro_id FROM regra_peca WHERE identificador = :identificador::uuid AND is_deleted = false",
            parametros,
        );

        return pecas;
    }

    async gravarPeca(dto: LivroPecaGravarDto): Promise<{ id: number }[]> {
        const parametros = {
            livroId: dto.livroId,
            pecaPaiId: dto.pecaPaiId,
            identificador: dto.peca.identificador,
            tipo: dto.peca.tipo,
            ancora: dto.peca.ancora,
            ordem: dto.peca.ordem,
            dados: JSON.stringify(dto.peca.dados),
        };

        const gravadas = await this.executarConsulta<{ id: number }>(
            `INSERT INTO regra_peca
         (livro_id, peca_pai_id, tipo_regra_peca_id, identificador, ancora, ordem, dados,
          revisao, created_date, updated_date, is_deleted)
       SELECT :livroId, :pecaPaiId,
              (SELECT id FROM tipo_regra_peca WHERE codigo = :tipo AND is_deleted = false),
              :identificador::uuid, :ancora, :ordem, :dados::jsonb, 1, NOW(), NOW(), false
       ON CONFLICT (identificador) DO UPDATE
       SET peca_pai_id = EXCLUDED.peca_pai_id,
           tipo_regra_peca_id = EXCLUDED.tipo_regra_peca_id,
           ancora = EXCLUDED.ancora, ordem = EXCLUDED.ordem,
           dados = EXCLUDED.dados, revisao = regra_peca.revisao + 1,
           is_deleted = false, deleted_date = NULL
       WHERE regra_peca.livro_id = EXCLUDED.livro_id
       RETURNING id`,
            parametros,
        );

        return gravadas;
    }

    async gravarPublicacao(dto: LivroPublicacaoGravarDto): Promise<number> {
        const parametros = {
            livroId: dto.livroId,
            numero: dto.item.numero,
            formato: dto.item.formato,
            conteudo: JSON.stringify(dto.item.conteudo),
            publicacaoData: dto.item.publicacaoData,
            usuarioId: dto.usuarioId,
            nota: dto.item.nota,
        };

        const gravadas = await this.executarComando(
            `INSERT INTO livro_versao
         (livro_id, tipo_livro_versao_situacao_id, numero, formato, conteudo,
          publicacao_data, usuario_id, nota, created_date, updated_date, is_deleted)
       SELECT :livroId,
              (SELECT id FROM tipo_livro_versao_situacao
               WHERE codigo = 'PUBLICADA' AND is_deleted = false),
              :numero, :formato, :conteudo::jsonb, :publicacaoData::timestamptz,
              :usuarioId, :nota, NOW(), NOW(), false
       RETURNING id`,
            parametros,
        );

        return gravadas;
    }

    async restaurarPeca(dto: LivroPecaRecuperacaoLinhaDto): Promise<number> {
        const parametros = {
            linha: JSON.stringify(dto),
        };

        const restauradas = await this.executarComando(
            `UPDATE regra_peca
       SET peca_pai_id = origem.peca_pai_id,
           tipo_regra_peca_id = origem.tipo_regra_peca_id,
           ancora = origem.ancora, ordem = origem.ordem, dados = origem.dados,
           revisao = origem.revisao, is_deleted = origem.is_deleted,
           deleted_date = origem.deleted_date
       FROM jsonb_populate_record(NULL::regra_peca, :linha::jsonb) AS origem
       WHERE regra_peca.id = origem.id AND regra_peca.livro_id = origem.livro_id
         AND regra_peca.identificador = origem.identificador`,
            parametros,
        );

        return restauradas;
    }

    async restaurarAncora(dto: LivroAncoraRecuperacaoLinhaDto): Promise<number> {
        const parametros = {
            linha: JSON.stringify(dto),
        };

        const restauradas = await this.executarComando(
            `UPDATE regra_peca_ancora_antiga SET regra_peca_id = origem.regra_peca_id,
      ancora = origem.ancora, is_deleted = origem.is_deleted, deleted_date = origem.deleted_date
      FROM jsonb_populate_record(NULL::regra_peca_ancora_antiga, :linha::jsonb) AS origem
      WHERE regra_peca_ancora_antiga.id = origem.id AND regra_peca_ancora_antiga.livro_id = origem.livro_id`,
            parametros,
        );

        return restauradas;
    }

    /** Só flags: fotografia original não é reescrita, portanto o trigger permanece ativo. */
    async restaurarVersao(dto: LivroVersaoRecuperacaoLinhaDto): Promise<number> {
        const parametros = {
            id: dto.id,
            livroId: dto.livro_id,
            isDeleted: dto.is_deleted,
            deletedDate: dto.deleted_date,
            linha: JSON.stringify(dto),
        };

        const restauradas = await this.executarComando(
            `UPDATE livro_versao SET is_deleted = :isDeleted, deleted_date = :deletedDate::timestamptz
      WHERE id = :id AND livro_id = :livroId
      AND (to_jsonb(livro_versao) - 'updated_date' - 'is_deleted' - 'deleted_date') =
          (:linha::jsonb - 'updated_date' - 'is_deleted' - 'deleted_date')`,
            parametros,
        );

        return restauradas;
    }
}
