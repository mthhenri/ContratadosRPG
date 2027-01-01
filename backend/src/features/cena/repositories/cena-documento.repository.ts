import { Inject, Injectable } from "@nestjs/common";
import type {
    CenaDocumentoCenaListarDto,
    CenaDocumentoFocoInternoDefinirDto,
    CenaDocumentoInternoCriarDto,
    CenaDocumentoLinhaDto,
    CenaDocumentoOrdemInternoAlterarDto,
    CenaDocumentoOrdemMaiorRecuperarDto,
    CenaDocumentoPalcoInternoDefinirDto,
    CenaDocumentoPalcoRecuperadoDto,
    CenaDocumentoPalcoRecuperarDto,
    CenaDocumentoRecuperarDto,
    CenaDocumentoVinculoExcluirDto,
    CenaDocumentoVinculoRecuperarDto,
} from "@contratados-rpg/shared/dtos/cena";
import type { Knex } from "knex";
import { BaseRepository } from "../../../core/base/base.repository";
import { KNEX_CONNECTION } from "../../../database/database.provider";

const COLUNAS = `cena_documento.id, cena_documento.cena_id AS "cenaId",
            cena_documento.documento_id AS "documentoId", cena_documento.ordem,
            cena_documento.em_foco AS "emFoco",
            (cena_documento.no_palco AND documento.revelado) AS "noPalco",
            documento.titulo, documento.imagem_url AS "imagemUrl", tipo_documento.codigo AS tipo,
            documento.revelado`;

const JUNCOES = `INNER JOIN documento
              ON documento.id = cena_documento.documento_id
             AND documento.is_deleted = false
            INNER JOIN tipo_documento
              ON tipo_documento.id = documento.tipo_documento_id
             AND tipo_documento.is_deleted = false`;

/**
 * SQL de `cena_documento`, o vínculo entre cena e documento. Permissão e revelação são da service; o
 * título, o tipo e o revelado vêm do `JOIN`, e este repositório nunca escreve em `documento`.
 */
@Injectable()
export class CenaDocumentoRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "cena_documento");
    }

    async anexar(dto: CenaDocumentoInternoCriarDto): Promise<CenaDocumentoLinhaDto> {
        // A gravação.
        const parametros = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
            ordem: dto.ordem,
        };

        const [inserido] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO cena_documento
               (cena_id, documento_id, ordem, em_foco, no_palco, created_date, updated_date, is_deleted)
             SELECT :cenaId, :documentoId, :ordem, false, false, NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );

        // O vínculo com os dados do documento.
        const cenaDocumentoRecuperarDto: CenaDocumentoRecuperarDto = {
            id: inserido.id,
        };

        const vinculo = (await this.recuperarPorId(cenaDocumentoRecuperarDto)) as CenaDocumentoLinhaDto;

        return vinculo;
    }

    async recuperarPorId(dto: CenaDocumentoRecuperarDto): Promise<CenaDocumentoLinhaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [linha] = await this.executarConsulta<CenaDocumentoLinhaDto>(
            `SELECT ${COLUNAS}
             FROM cena_documento
             ${JUNCOES}
             WHERE cena_documento.id = :id AND cena_documento.is_deleted = false`,
            parametros,
        );

        const vinculo = linha ?? null;

        return vinculo;
    }

    async recuperarPorCenaEDocumento(dto: CenaDocumentoVinculoRecuperarDto): Promise<CenaDocumentoLinhaDto | null> {
        const parametros = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
        };

        const [linha] = await this.executarConsulta<CenaDocumentoLinhaDto>(
            `SELECT ${COLUNAS}
             FROM cena_documento
             ${JUNCOES}
             WHERE cena_documento.cena_id = :cenaId
               AND cena_documento.documento_id = :documentoId
               AND cena_documento.is_deleted = false`,
            parametros,
        );

        const vinculo = linha ?? null;

        return vinculo;
    }

    /** A coluna na ordem manual; `apenasRevelados` é o recorte de jogador e espectador. */
    async listarPorCena(dto: CenaDocumentoCenaListarDto): Promise<CenaDocumentoLinhaDto[]> {
        const parametros = {
            cenaId: dto.cenaId,
            apenasRevelados: dto.apenasRevelados,
        };

        const linhas = await this.executarConsulta<CenaDocumentoLinhaDto>(
            `SELECT ${COLUNAS}
             FROM cena_documento
             ${JUNCOES}
             WHERE cena_documento.cena_id = :cenaId
               AND cena_documento.is_deleted = false
               AND (:apenasRevelados::boolean = false OR documento.revelado = true)
             ORDER BY cena_documento.ordem ASC`,
            parametros,
        );

        return linhas;
    }

    async recuperarMaiorOrdem(dto: CenaDocumentoOrdemMaiorRecuperarDto): Promise<number> {
        const parametros = {
            cenaId: dto.cenaId,
        };

        const [linha] = await this.executarConsulta<{ maiorOrdem: number | null }>(
            `SELECT MAX(ordem) AS "maiorOrdem"
             FROM cena_documento
             WHERE cena_id = :cenaId AND is_deleted = false`,
            parametros,
        );

        const maiorOrdem = linha?.maiorOrdem ?? 0;

        return maiorOrdem;
    }

    async alterarOrdem(dto: CenaDocumentoOrdemInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            ordem: dto.ordem,
        };

        await this.executarComando(
            `UPDATE cena_documento SET ordem = :ordem WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /**
     * Dentro da transação da service. Serializa as trocas pela cena e libera o índice único parcial
     * antes de marcar o novo foco, qualquer que seja a ordem física dos vínculos.
     */
    async definirFoco(dto: CenaDocumentoFocoInternoDefinirDto): Promise<void> {
        // A cena é travada.
        const parametrosCena = {
            cenaId: dto.cenaId,
        };

        await this.executarConsulta<{ id: number }>(
            `SELECT id FROM cena WHERE id = :cenaId AND is_deleted = false FOR UPDATE`,
            parametrosCena,
        );

        // O foco antigo sai.
        await this.executarComando(
            `UPDATE cena_documento SET em_foco = false
             WHERE cena_id = :cenaId AND is_deleted = false AND em_foco = true`,
            parametrosCena,
        );

        // E o novo entra.
        const parametrosFoco = {
            cenaId: dto.cenaId,
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE cena_documento
             SET em_foco = COALESCE(cena_documento.id = :id, false)
             WHERE cena_id = :cenaId AND is_deleted = false`,
            parametrosFoco,
        );
    }

    /** A marca crua de palco, sem considerar a revelação. */
    async recuperarPalcoMarcado(
        dto: CenaDocumentoPalcoRecuperarDto,
    ): Promise<CenaDocumentoPalcoRecuperadoDto | null> {
        const parametros = {
            cenaId: dto.cenaId,
        };

        const [linha] = await this.executarConsulta<CenaDocumentoPalcoRecuperadoDto>(
            `SELECT id FROM cena_documento
             WHERE cena_id = :cenaId AND is_deleted = false AND no_palco = true`,
            parametros,
        );

        const palco = linha ?? null;

        return palco;
    }

    /** O mesmo de `definirFoco`, para `no_palco`. */
    async definirPalco(dto: CenaDocumentoPalcoInternoDefinirDto): Promise<void> {
        // A cena é travada.
        const parametrosCena = {
            cenaId: dto.cenaId,
        };

        await this.executarConsulta<{ id: number }>(
            `SELECT id FROM cena WHERE id = :cenaId AND is_deleted = false FOR UPDATE`,
            parametrosCena,
        );

        // O palco antigo sai.
        await this.executarComando(
            `UPDATE cena_documento SET no_palco = false
             WHERE cena_id = :cenaId AND is_deleted = false AND no_palco = true`,
            parametrosCena,
        );

        // E o novo entra.
        const parametrosPalco = {
            cenaId: dto.cenaId,
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE cena_documento
             SET no_palco = COALESCE(cena_documento.id = :id, false)
             WHERE cena_id = :cenaId AND is_deleted = false`,
            parametrosPalco,
        );
    }

    /** Exclusão lógica do vínculo: o documento na biblioteca não muda. */
    async remover(dto: CenaDocumentoVinculoExcluirDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }
}
