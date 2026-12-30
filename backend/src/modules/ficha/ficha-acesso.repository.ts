import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import { RepositoryGenerico } from "../../core/generico";
import { KNEX_CONNECTION } from "../../database/database.provider";
import { FICHA_ACESSO } from "./ficha-acesso.entidade";

@Injectable()
export class FichaAcessoRepository extends RepositoryGenerico<typeof FICHA_ACESSO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, FICHA_ACESSO);
    }
}
