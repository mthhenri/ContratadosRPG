import knex, { type Knex } from "knex";
import { describe, expect, it } from "vitest";
import {
    CadenciaEnum,
    CenaStatusEnum,
    CenaTipoEnum,
    EncontroStatusEnum,
    TipoCampanhaMembroPapelEnum,
    TipoFichaEnum,
    TipoMotorEnum,
} from "@contratados-rpg/shared/enums";
import type { FichaJogadorDadosDto } from "@contratados-rpg/shared/dtos/ficha";
import configuracao from "../../../knexfile";
import { contextoTransacao } from "../../database/transacao.service";
import { CampanhaRepository } from "../../modules/campanha/campanha.repository";
import { CenaRepository } from "../../modules/cena/cena.repository";
import { EncontroRepository } from "../../modules/encontro/encontro.repository";
import { FichaRepository } from "../../modules/ficha/ficha.repository";

/**
 * A marca do motor de regras (migration 0048) no PostgreSQL local, que os repositórios dublados não
 * alcançam. Exige um banco migrado e populado (`db:seed:dev`); tudo é desfeito no fim. Rodar com
 * `TESTAR_POSTGRES_MOTOR=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_MOTOR === "1")("motor no PostgreSQL local", () => {
    const desfazer = new Error("desfazer");

    async function comBancoDesfeito(
        verificar: (transacao: Knex.Transaction, conexao: Knex) => Promise<void>,
    ): Promise<void> {
        const parametros = configuracao.connection as Knex.PgConnectionConfig;
        expect(["localhost", "127.0.0.1", "::1"]).toContain(parametros.host);
        const conexao = knex(configuracao);
        try {
            await expect(conexao.transaction(async (transacao) => {
                await contextoTransacao.run(transacao, () => verificar(transacao, conexao));
                throw desfazer;
            })).rejects.toBe(desfazer);
        } finally {
            await conexao.destroy();
        }
    }

    /** Um registro ativo do seed; a ficha vem sempre de uma campanha. */
    async function primeiroRegistro(
        transacao: Knex.Transaction,
        tabela: "usuario" | "ficha",
    ): Promise<{ id: number; campanhaId: number }> {
        const colunas = tabela === "ficha" ? "id, campanha_id AS \"campanhaId\"" : "id";
        const filtro = tabela === "ficha" ? "AND campanha_id IS NOT NULL" : "";
        const resultado = await transacao.raw<{ rows: { id: number; campanhaId: number }[] }>(
            `SELECT ${colunas} FROM ${tabela} WHERE is_deleted = false ${filtro} ORDER BY id LIMIT 1`,
        );
        return resultado.rows[0];
    }

    it.each([TipoMotorEnum.V4, TipoMotorEnum.V5])(
        "grava %s em campanha e ficha e devolve o código em toda leitura",
        async (motor) => {
            await comBancoDesfeito(async (transacao, conexao) => {
                const campanhas = new CampanhaRepository(conexao);
                const fichas = new FichaRepository(conexao);
                const { id: usuarioId } = await primeiroRegistro(transacao, "usuario");

                const campanha = await campanhas.criarCampanha({
                    nome: "Marca", codigoConvite: "MARCAJ48", codigoConviteEspectador: "MARCAE48",
                    motor,
                });
                expect(campanha.motor).toBe(motor);
                expect((await campanhas.recuperarPorId({ id: campanha.id }))?.motor).toBe(motor);

                const criada = await fichas.criarFicha({
                    campanhaId: campanha.id, usuarioId, tipo: TipoFichaEnum.JOGADOR, motor,
                    nome: "Marca", cor: null, dados: { nivel: 1 } as FichaJogadorDadosDto,
                });
                const { id } = criada;
                const dados = { nivel: 2, estado: {} } as FichaJogadorDadosDto;
                const leituras = [
                    criada,
                    await fichas.recuperarPorId({ id }),
                    await fichas.alterarFicha({ id, nome: "Marca 2", dados }),
                    await fichas.alterarVitalidade({ id, estado: { vidaAtual: 3 } }),
                    await fichas.alterarInventario({ id, dados }),
                    await fichas.atribuirCampanha({ id, campanhaId: null }),
                    await fichas.atribuirCampanha({ id, campanhaId: campanha.id }),
                    ...await fichas.listarPorCampanha({ campanhaId: campanha.id }),
                    ...await fichas.listarVisiveisParaUsuario({
                        campanhaId: campanha.id, usuarioId,
                    }),
                    (await fichas.listarPorUsuario({ usuarioId })).find((ficha) => ficha.id === id),
                ];
                expect(leituras).toHaveLength(10);
                expect(leituras.map((ficha) => ficha?.motor)).toEqual(leituras.map(() => motor));
            });
        },
    );

    it("vínculo, cena, encontro e combatente trazem o motor da campanha e da ficha", async () => {
        await comBancoDesfeito(async (transacao, conexao) => {
            const fichas = new FichaRepository(conexao);
            const encontros = new EncontroRepository(conexao);
            const { id: usuarioId } = await primeiroRegistro(transacao, "usuario");
            const { id: campanhaId } = await new CampanhaRepository(conexao).criarCampanha({
                nome: "Marca", codigoConvite: "MARCAJ48", codigoConviteEspectador: "MARCAE48",
                motor: TipoMotorEnum.V5,
            });
            const campanhas = new CampanhaRepository(conexao);
            await campanhas.criarMembro({
                campanhaId, usuarioId, papel: TipoCampanhaMembroPapelEnum.MESTRE,
            });
            expect(await campanhas.recuperarMembro({ campanhaId, usuarioId }))
                .toEqual({ papel: TipoCampanhaMembroPapelEnum.MESTRE, motor: TipoMotorEnum.V5 });

            const cena = await new CenaRepository(conexao).criarCena({
                campanhaId, nome: "Marca", tipo: CenaTipoEnum.COMBATE,
                status: CenaStatusEnum.PLANEJADA, ordem: 1,
            });
            const encontro = await encontros.criarEncontro({
                campanhaId, cenaId: cena.id, nome: "Marca", status: EncontroStatusEnum.MONTAGEM,
            });
            expect([cena.motor, encontro.motor]).toEqual([TipoMotorEnum.V5, TipoMotorEnum.V5]);

            // Marcas diferentes de propósito: a do combatente é a da ficha, não a da campanha.
            const ficha = await fichas.criarFicha({
                campanhaId, usuarioId, tipo: TipoFichaEnum.JOGADOR, motor: TipoMotorEnum.V4,
                nome: "Marca", cor: null, dados: { nivel: 1 } as FichaJogadorDadosDto,
            });
            await encontros.adicionarCombatente({
                encontroId: encontro.id, fichaId: ficha.id, nomeAvulso: null, vidaMaximaAvulso: null,
                vidaAtualAvulso: null, cadencia: CadenciaEnum.SINGULAR, turnosPorRodada: 1, ordem: 1,
                corAvulso: null,
            });
            const combatentes = await encontros.listarCombatentes({ encontroId: encontro.id });
            expect(combatentes.map((linha) => linha.fichaMotor)).toEqual([TipoMotorEnum.V4]);
        });
    });

    it("lê como V4 o registro que a API anterior criou sem marca", async () => {
        await comBancoDesfeito(async (transacao, conexao) => {
            const ficha = await primeiroRegistro(transacao, "ficha");
            await transacao("ficha").where({ id: ficha.id }).update({ tipo_motor_id: null });
            await transacao("campanha").where({ id: ficha.campanhaId })
                .update({ tipo_motor_id: null });

            const lida = await new FichaRepository(conexao).recuperarPorId({ id: ficha.id });
            const campanha = await new CampanhaRepository(conexao)
                .recuperarPorId({ id: ficha.campanhaId });
            expect([lida?.motor, campanha?.motor]).toEqual([TipoMotorEnum.V4, TipoMotorEnum.V4]);
        });
    });

    it("não aceita marca que não existe em tipo_motor", async () => {
        await comBancoDesfeito(async (transacao) => {
            const ficha = await primeiroRegistro(transacao, "ficha");
            await expect(transacao.transaction((ponto) =>
                ponto("ficha").where({ id: ficha.id }).update({ tipo_motor_id: 9999 }),
            )).rejects.toThrow("fk_ficha_tipo_motor");
        });
    });
});
