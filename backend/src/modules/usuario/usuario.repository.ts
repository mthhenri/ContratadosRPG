import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type { UsuarioListarDto, UsuarioRecuperarDto } from "@contratados-rpg/shared/dtos/usuario";
import { RepositoryGenerico } from "../../core/generico";
import { KNEX_CONNECTION } from "../../database/database.provider";
import { USUARIO } from "./usuario.entidade";

@Injectable()
export class UsuarioRepository extends RepositoryGenerico<typeof USUARIO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, USUARIO);
    }

    /** A busca da gestão procura no login e no nome ao mesmo tempo. */
    protected override listarCustom(
        consulta: Knex.QueryBuilder, { busca, ...filtros }: Partial<UsuarioListarDto>,
    ) {
        if (busca) {
            consulta.whereRaw("(usuario.login ILIKE :busca OR usuario.nome ILIKE :busca)", {
                busca: `%${busca}%`,
            });
        }
        return filtros;
    }

    /** Desconecta a conta de todos os aparelhos. */
    async revogarTokens({ id }: UsuarioRecuperarDto): Promise<void> {
        await this.tabela().where({ id }).increment("token_versao");
    }
}
