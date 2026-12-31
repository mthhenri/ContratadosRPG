import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type {
    UsuarioIdentidadeSessaoDto,
    UsuarioPassagemInternoConsumirDto,
    UsuarioPassagemInternoCriarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { BaseRepository } from "../../../core/base/base.repository";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/** Persistência da passagem entre os sites (m13-04). A validade é conferida no relógio do banco. */
@Injectable()
export class PassagemRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "usuario_passagem");
    }

    async criarPassagem(dto: UsuarioPassagemInternoCriarDto): Promise<void> {
        const parametros = {
            usuarioId: dto.usuarioId,
            tokenVersao: dto.tokenVersao,
            codigoHash: dto.codigoHash,
        };

        await this.executarComando(
            `INSERT INTO usuario_passagem
               (usuario_id, token_versao, codigo_hash, expiracao_data,
                created_date, updated_date, is_deleted)
             SELECT :usuarioId, :tokenVersao, :codigoHash, NOW() + INTERVAL '1 minute',
                    NOW(), NOW(), false
             RETURNING id`,
            parametros,
        );
    }

    /**
     * Gasta o código e devolve a conta, num comando só: de dois pedidos simultâneos, o segundo espera
     * a linha e já a encontra gasta. `null` para código inexistente, gasto, vencido, ou de conta
     * excluída ou com as sessões encerradas depois do pedido.
     */
    async consumirPassagem(dto: UsuarioPassagemInternoConsumirDto): Promise<UsuarioIdentidadeSessaoDto | null> {
        const parametros = {
            codigoHash: dto.codigoHash,
        };

        const [encontrado] = await this.executarConsulta<UsuarioIdentidadeSessaoDto>(
            `UPDATE usuario_passagem
             SET consumo_data = NOW()
             FROM usuario
             JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id
               AND tipo_usuario.is_deleted = false
             WHERE usuario_passagem.codigo_hash = :codigoHash
               AND usuario_passagem.is_deleted = false
               AND usuario_passagem.consumo_data IS NULL
               AND usuario_passagem.expiracao_data > NOW()
               AND usuario.id = usuario_passagem.usuario_id
               AND usuario.is_deleted = false
               AND usuario.token_versao = usuario_passagem.token_versao
             RETURNING usuario.id, usuario.login, usuario.nome, tipo_usuario.codigo AS tipo,
               usuario.token_versao AS "tokenVersao"`,
            parametros,
        );

        const usuario = encontrado ?? null;

        return usuario;
    }
}
