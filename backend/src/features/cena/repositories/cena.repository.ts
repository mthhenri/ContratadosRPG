import { Inject, Injectable } from "@nestjs/common";
import type {
    CenaAtivaRecuperarDto,
    CenaCampanhaListarDto,
    CenaDocumentoMarcasLimparDto,
    CenaInternoCriarDto,
    CenaLinhaDto,
    CenaOrdemInternoAlterarDto,
    CenaOrdemMaiorRecuperarDto,
    CenaRecuperarDto,
    CenaResumoDto,
    CenaStatusInternoAlterarDto,
    CenaTipoInternoAlterarDto,
    CenaTravarDto,
} from "@contratados-rpg/shared/dtos/cena";
import { CenaStatusEnum } from "@contratados-rpg/shared/enums";
import type { Knex } from "knex";
import { BaseRepository } from "../../../core/base/base.repository";
import { colunaMotorDaCampanha } from "../../../core/motor/motor.sql";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/** Colunas do recorte `CenaLinhaDto`, com os `codigo`s e o encontro resolvidos pelos `JOIN`s. */
const COLUNAS_CENA = `cena.id, cena.campanha_id AS "campanhaId", cena.nome,
            tipo_cena.codigo AS tipo, tipo_cena_status.codigo AS status, cena.ordem,
            encontro.id AS "encontroId", ${colunaMotorDaCampanha("cena")}`;

/** `JOIN`s de `COLUNAS_CENA`: `LEFT` no encontro, porque nem todo tipo de cena tem um. */
const JUNCOES_CENA = `INNER JOIN tipo_cena
              ON tipo_cena.id = cena.tipo_cena_id
             AND tipo_cena.is_deleted = false
            INNER JOIN tipo_cena_status
              ON tipo_cena_status.id = cena.tipo_cena_status_id
             AND tipo_cena_status.is_deleted = false
            LEFT JOIN LATERAL (
              SELECT encontro_da_cena.id
              FROM encontro AS encontro_da_cena
              WHERE encontro_da_cena.cena_id = cena.id
                AND encontro_da_cena.is_deleted = false
              ORDER BY encontro_da_cena.id DESC
              LIMIT 1
            ) AS encontro ON true`;

/**
 * SQL de `cena`. Permissão, a invariante de uma cena ativa e a trava anti-vazamento são da service;
 * `tipo` e `status` viram `codigo` aqui.
 *
 * O encontro da cena é o mais recente dela: desde a troca de tipo uma cena pode ter vários, e só o
 * mais recente pode estar aberto. Se ele vale para o tipo atual é a service que decide; escrever nele
 * é do `EncontroRepository`.
 */
@Injectable()
export class CenaRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "cena");
    }

    async criarCena(dto: CenaInternoCriarDto): Promise<CenaLinhaDto> {
        // A gravação.
        const parametros = {
            campanhaId: dto.campanhaId,
            tipo: dto.tipo,
            status: dto.status,
            nome: dto.nome,
            ordem: dto.ordem,
        };

        const [cenaInserida] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO cena
               (campanha_id, tipo_cena_id, tipo_cena_status_id, nome, ordem,
                created_date, updated_date, is_deleted)
             SELECT :campanhaId,
                    (SELECT id FROM tipo_cena WHERE codigo = :tipo AND is_deleted = false),
                    (SELECT id FROM tipo_cena_status WHERE codigo = :status AND is_deleted = false),
                    :nome, :ordem, NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );

        // A linha com os códigos resolvidos.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: cenaInserida.id,
        };

        const cena = (await this.recuperarPorId(cenaRecuperarDto)) as CenaLinhaDto;

        return cena;
    }

    async recuperarPorId(dto: CenaRecuperarDto): Promise<CenaLinhaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [cenaEncontrada] = await this.executarConsulta<CenaLinhaDto>(
            `SELECT ${COLUNAS_CENA}
             FROM cena
             ${JUNCOES_CENA}
             WHERE cena.id = :id AND cena.is_deleted = false`,
            parametros,
        );

        const cena = cenaEncontrada ?? null;

        return cena;
    }

    /** A service decide a troca da cena ativa com esta consulta, dentro da transação. */
    async recuperarAtivaPorCampanha(dto: CenaAtivaRecuperarDto): Promise<CenaLinhaDto | null> {
        const parametros = {
            campanhaId: dto.campanhaId,
            statusAtiva: CenaStatusEnum.ATIVA,
        };

        const [cenaAtiva] = await this.executarConsulta<CenaLinhaDto>(
            `SELECT ${COLUNAS_CENA}
             FROM cena
             ${JUNCOES_CENA}
             WHERE cena.campanha_id = :campanhaId
               AND cena.is_deleted = false
               AND tipo_cena_status.codigo = :statusAtiva
             ORDER BY cena.id ASC
             LIMIT 1`,
            parametros,
        );

        const cena = cenaAtiva ?? null;

        return cena;
    }

    /**
     * A ativa primeiro, depois as planejadas na ordem do mestre e por fim as encerradas, a mais
     * recente primeiro. O recorte de cada papel vem da service.
     */
    async listarPorCampanha(dto: CenaCampanhaListarDto): Promise<CenaResumoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            incluirPlanejadas: dto.incluirPlanejadas,
            incluirEncerradas: dto.incluirEncerradas,
            statusAtiva: CenaStatusEnum.ATIVA,
            statusPlanejada: CenaStatusEnum.PLANEJADA,
            statusEncerrada: CenaStatusEnum.ENCERRADA,
        };

        const cenas = await this.executarConsulta<CenaResumoDto>(
            `SELECT cena.id, cena.nome, tipo_cena.codigo AS tipo, tipo_cena_status.codigo AS status,
                    (encontro.id IS NOT NULL) AS "temEncontro"
             FROM cena
             ${JUNCOES_CENA}
             WHERE cena.campanha_id = :campanhaId
               AND cena.is_deleted = false
               AND (:incluirPlanejadas::boolean OR tipo_cena_status.codigo <> :statusPlanejada)
               AND (:incluirEncerradas::boolean OR tipo_cena_status.codigo <> :statusEncerrada)
             ORDER BY CASE tipo_cena_status.codigo
                        WHEN :statusAtiva THEN 0
                        WHEN :statusPlanejada THEN 1
                        ELSE 2
                      END,
                      CASE WHEN tipo_cena_status.codigo = :statusPlanejada THEN cena.ordem END ASC,
                      cena.updated_date DESC,
                      cena.id DESC`,
            parametros,
        );

        return cenas;
    }

    async recuperarMaiorOrdem(dto: CenaOrdemMaiorRecuperarDto): Promise<number> {
        const parametros = {
            campanhaId: dto.campanhaId,
        };

        const [linha] = await this.executarConsulta<{ maiorOrdem: number | null }>(
            `SELECT MAX(cena.ordem) AS "maiorOrdem"
             FROM cena
             WHERE cena.campanha_id = :campanhaId AND cena.is_deleted = false`,
            parametros,
        );

        const maiorOrdem = linha?.maiorOrdem ?? 0;

        return maiorOrdem;
    }

    async alterarStatus(dto: CenaStatusInternoAlterarDto): Promise<CenaLinhaDto> {
        // A troca de situação.
        const parametros = {
            id: dto.id,
            status: dto.status,
        };

        await this.executarComando(
            `UPDATE cena
             SET tipo_cena_status_id = (SELECT id FROM tipo_cena_status
                                        WHERE codigo = :status AND is_deleted = false)
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        // Como ela ficou.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cena = (await this.recuperarPorId(cenaRecuperarDto)) as CenaLinhaDto;

        return cena;
    }

    /**
     * Trava a linha até o fim da transação: serializa troca de tipo e encerramento da mesma cena, o que
     * garante no máximo um encontro aberto por cena.
     */
    async travarPorId(dto: CenaTravarDto): Promise<void> {
        const parametros = {
            id: dto.id,
        };

        await this.executarConsulta<{ id: number }>(
            `SELECT cena.id FROM cena WHERE cena.id = :id AND cena.is_deleted = false FOR UPDATE`,
            parametros,
        );
    }

    async alterarTipo(dto: CenaTipoInternoAlterarDto): Promise<CenaLinhaDto> {
        // A troca de tipo.
        const parametros = {
            id: dto.id,
            tipo: dto.tipo,
        };

        await this.executarComando(
            `UPDATE cena
             SET tipo_cena_id = (SELECT id FROM tipo_cena
                                 WHERE codigo = :tipo AND is_deleted = false)
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        // Como ela ficou.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cena = (await this.recuperarPorId(cenaRecuperarDto)) as CenaLinhaDto;

        return cena;
    }

    /**
     * Zera `no_palco` e `em_foco` ao sair da Investigação: sem isso, voltar ao tipo reapresentaria
     * sozinho o documento que estava no palco. Fica aqui porque a `CenaService` só depende deste.
     */
    async limparMarcasDocumentos(dto: CenaDocumentoMarcasLimparDto): Promise<void> {
        const parametros = {
            cenaId: dto.cenaId,
        };

        await this.executarComando(
            `UPDATE cena_documento SET no_palco = false, em_foco = false
             WHERE cena_id = :cenaId AND is_deleted = false AND (no_palco = true OR em_foco = true)`,
            parametros,
        );
    }

    async alterarOrdem(dto: CenaOrdemInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            ordem: dto.ordem,
        };

        await this.executarComando(
            `UPDATE cena
             SET ordem = :ordem
             WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }
}
