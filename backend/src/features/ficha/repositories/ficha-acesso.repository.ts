import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import { GenericRepository } from "../../../core/generics";
import { KNEX_CONNECTION } from "../../../database/database.provider";
import { FICHA_ACESSO } from "../entities/ficha-acesso.entidade";

@Injectable()
export class FichaAcessoRepository extends GenericRepository<typeof FICHA_ACESSO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, FICHA_ACESSO);
    }
}
