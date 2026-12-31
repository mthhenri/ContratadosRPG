import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type { UsuarioTokenRevogarDto } from "@contratados-rpg/shared/dtos/usuario";
import { GenericRepository } from "../../../core/generics";
import { KNEX_CONNECTION } from "../../../database/database.provider";
import { USUARIO } from "../entities/usuario.entidade";

@Injectable()
export class UsuarioRepository extends GenericRepository<typeof USUARIO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, USUARIO);
    }

    /** Desconecta a conta de todos os aparelhos. */
    async revogarTokens(dto: UsuarioTokenRevogarDto): Promise<void> {
        // A versão do token sobe um. Todo token antigo deixa de valer.
        await this.tabela().where("id", dto.id).increment("token_versao");
    }
}
