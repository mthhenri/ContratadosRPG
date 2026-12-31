import knex, { type Knex } from "knex";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import configuracao from "../../../knexfile";
import { transactionContext } from "../../database/transaction.service";
import { PassagemRepository } from "./repositories/passagem.repository";

/**
 * A passagem entre os sites (migration 0049) no PostgreSQL local: validade e uso único são decididos
 * pelo banco. Exige um banco migrado e populado (`db:seed:dev`). Rodar com `TESTAR_POSTGRES_MOTOR=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_MOTOR === "1")("passagem no PostgreSQL local", () => {
    let conexao: Knex;
    let transacao: Knex.Transaction;
    let conta: { id: number; tokenVersao: number };
    const codigoHash = "f".repeat(64);

    beforeAll(() => {
        const parametros = configuracao.connection as Knex.PgConnectionConfig;
        expect(["localhost", "127.0.0.1", "::1"]).toContain(parametros.host);
        conexao = knex(configuracao);
    });

    beforeEach(async () => {
        transacao = await conexao.transaction();
        conta = await transacao("usuario").where({ is_deleted: false }).orderBy("id")
            .first("id", { tokenVersao: "token_versao" });
        await noBanco((passagens) => passagens.criarPassagem({
            usuarioId: conta.id, tokenVersao: conta.tokenVersao, codigoHash,
        }));
        return () => transacao.rollback();
    });

    afterAll(() => conexao?.destroy());

    function noBanco<T>(acao: (passagens: PassagemRepository) => Promise<T>): Promise<T> {
        return transactionContext.run(transacao, () => acao(new PassagemRepository(conexao)));
    }

    const consumir = () => noBanco((passagens) => passagens.consumirPassagem({ codigoHash }));

    it("devolve a conta na primeira vez e nada na segunda", async () => {
        expect(await consumir()).toMatchObject({ id: conta.id, tokenVersao: conta.tokenVersao });
        expect(await consumir()).toBeNull();
    });

    it("vale 1 minuto", async () => {
        const { rows } = await transacao.raw<{ rows: { segundos: number }[] }>(
            `SELECT EXTRACT(EPOCH FROM expiracao_data - created_date)::int AS segundos
             FROM usuario_passagem WHERE codigo_hash = ?`, [codigoHash],
        );
        expect(rows[0].segundos).toBe(60);

        await transacao.raw(
            "UPDATE usuario_passagem SET expiracao_data = NOW() WHERE codigo_hash = ?", [codigoHash],
        );
        expect(await consumir()).toBeNull();
    });

    it.each([
        ["a conta foi excluída", { is_deleted: true }],
        ["as sessões foram encerradas", { token_versao: 999_999 }],
    ])("não vale mais quando %s", async (_motivo, mudanca) => {
        await transacao("usuario").where({ id: conta.id }).update(mudanca);
        expect(await consumir()).toBeNull();
    });
});
