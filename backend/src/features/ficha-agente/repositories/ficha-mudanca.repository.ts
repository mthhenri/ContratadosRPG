import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type {
    FichaMudancaInternoCriarDto,
    FichaMudancaInternoRecuperarDto,
    FichaMudancaInternoResumoDto,
    FichaMudancasDesfazerInternoListarDto,
    FichaMudancasHistoricoInternoListarDto,
    FichaMudancasInternoListarDto,
    MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { BaseRepository } from "../../../core/base/base.repository";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/** O autor entra mesmo com a conta excluída: o registro continua dizendo quem mudou. */
const COLUNAS = `
    ficha_mudanca.revisao,
    ficha_mudanca.revisao_base AS "revisaoBase",
    ficha_mudanca.revisao_restaurada AS "revisaoRestaurada",
    ficha_mudanca.codigo,
    ficha_mudanca.usuario_id AS "autorId",
    usuario.nome AS "autorNome",
    ficha_mudanca.created_date AS data,
    ficha_mudanca.mudancas`;

/** SQL de `ficha_mudanca`, o registro das gravações da ficha 5.0.0 (m13-05). */
@Injectable()
export class FichaMudancaRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "ficha_mudanca");
    }

    async criarMudanca(dto: FichaMudancaInternoCriarDto): Promise<void> {
        await this.executarComando(
            `INSERT INTO ficha_mudanca
               (ficha_id, usuario_id, codigo, revisao, revisao_base, revisao_restaurada, mudancas,
                mudancas_desfazer, created_date, updated_date, is_deleted)
             SELECT :fichaId, :usuarioId, :codigo, :revisao, :revisaoBase, :revisaoRestaurada,
                    :mudancas::jsonb, :mudancasDesfazer::jsonb, NOW(), NOW(), false`,
            {
                ...dto,
                mudancas: JSON.stringify(dto.mudancas),
                mudancasDesfazer: JSON.stringify(dto.mudancasDesfazer),
            },
        );
    }

    /** Se este envio já foi gravado nesta ficha. */
    async avaliarCodigoGravado(dto: FichaMudancaInternoRecuperarDto): Promise<boolean> {
        const linhas = await this.executarConsulta<{ id: number }>(
            `SELECT ficha_mudanca.id
             FROM ficha_mudanca
             WHERE ficha_mudanca.ficha_id = :fichaId AND ficha_mudanca.codigo = :codigo
               AND ficha_mudanca.is_deleted = false`,
            { fichaId: dto.fichaId, codigo: dto.codigo },
        );
        return linhas.length > 0;
    }

    async listarMudancas(
        dto: FichaMudancasInternoListarDto,
    ): Promise<FichaMudancaInternoResumoDto[]> {
        return this.executarConsulta<FichaMudancaInternoResumoDto>(
            `SELECT ${COLUNAS}
             FROM ficha_mudanca
             INNER JOIN usuario ON usuario.id = ficha_mudanca.usuario_id
             WHERE ficha_mudanca.ficha_id = :fichaId AND ficha_mudanca.is_deleted = false
               AND ficha_mudanca.revisao > :depoisDe AND ficha_mudanca.revisao <= :ate
             ORDER BY ficha_mudanca.revisao ASC
             LIMIT :limite`,
            { ...dto },
        );
    }

    async listarHistorico(
        dto: FichaMudancasHistoricoInternoListarDto,
    ): Promise<FichaMudancaInternoResumoDto[]> {
        return this.executarConsulta<FichaMudancaInternoResumoDto>(
            `SELECT ${COLUNAS}
             FROM ficha_mudanca
             INNER JOIN usuario ON usuario.id = ficha_mudanca.usuario_id
             WHERE ficha_mudanca.ficha_id = :fichaId AND ficha_mudanca.is_deleted = false
               AND (:antesDe::int IS NULL OR ficha_mudanca.revisao < :antesDe::int)
             ORDER BY ficha_mudanca.revisao DESC
             LIMIT :limite`,
            { ...dto },
        );
    }

    /** Como desfazer cada revisão depois de um ponto, da mais nova para a mais antiga. */
    async listarMudancasDesfazer(
        dto: FichaMudancasDesfazerInternoListarDto,
    ): Promise<(readonly MudancaDto[])[]> {
        const linhas = await this.executarConsulta<{ mudancasDesfazer: readonly MudancaDto[] }>(
            `SELECT ficha_mudanca.mudancas_desfazer AS "mudancasDesfazer"
             FROM ficha_mudanca
             WHERE ficha_mudanca.ficha_id = :fichaId AND ficha_mudanca.is_deleted = false
               AND ficha_mudanca.revisao > :depoisDe
             ORDER BY ficha_mudanca.revisao DESC`,
            { fichaId: dto.fichaId, depoisDe: dto.depoisDe },
        );
        return linhas.map(({ mudancasDesfazer }) => mudancasDesfazer);
    }
}
