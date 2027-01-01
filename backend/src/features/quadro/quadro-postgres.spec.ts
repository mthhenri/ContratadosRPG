import { QuadroAncoraTipoEnum, TipoQuadroEnum, TipoQuadroItemEnum } from '@contratados-rpg/shared/enums';
import knex, { type Knex } from 'knex';
import { describe, expect, it } from 'vitest';
import configuracao from '../../../knexfile';
import { transactionContext } from '../../database/transaction.service';
import { PaginaCadernoRepository } from '../pagina-caderno/repositories/pagina-caderno.repository';
import { QuadroRepository } from '../quadro-propagacao/repositories/quadro.repository';

/**
 * Travas do schema do quadro (migrations 0042 e 0043) no PostgreSQL local, que o repositório dublado não
 * alcança. Exige um banco migrado com ao menos um membro de campanha; tudo é desfeito no fim.
 * Rodar com `TESTAR_POSTGRES_QUADRO=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_QUADRO === '1')('quadro no PostgreSQL local', () => {
  it('um lugar ativo por item e quadro, uma referência e coerente com o tipo', async () => {
    const parametros = configuracao.connection as Knex.PgConnectionConfig;
    expect(['localhost', '127.0.0.1', '::1']).toContain(parametros.host);
    const conexao = knex(configuracao);
    const repositorio = new QuadroRepository(conexao);
    const desfazer = new Error('desfazer');

    try {
      await expect(
        conexao.transaction(async (transacao) => {
          await transactionContext.run(transacao, async () => {
            const membro = await transacao.raw<{
              rows: { campanhaId: number; usuarioId: number; usuarioNome: string }[];
            }>(
              `SELECT campanha_membro.campanha_id AS "campanhaId",
                      campanha_membro.usuario_id AS "usuarioId",
                      usuario.nome AS "usuarioNome"
               FROM campanha_membro
               INNER JOIN usuario
                 ON usuario.id = campanha_membro.usuario_id AND usuario.is_deleted = false
               WHERE campanha_membro.is_deleted = false LIMIT 1`,
            );
            const { campanhaId, usuarioId } = membro.rows[0];
            const quadro = TipoQuadroEnum.JOGADOR;
            const notaId = await repositorio.criarNota({
              campanhaId,
              quadroOrigem: quadro,
              usuarioAutorId: usuarioId,
              titulo: 'Trava',
              conteudoMarkdown: '',
              privado: true,
            });
            const novoLugar = {
              campanhaId,
              quadro,
              tipoItem: TipoQuadroItemEnum.NOTA,
              itemId: notaId,
              posicaoX: 1,
              posicaoY: 2,
              largura: 250,
              rotacao: -1.5,
              categoriaId: null,
              usuarioAutorId: usuarioId,
            };

            const lugarId = (await repositorio.criarLugar(novoLugar)) as number;
            await expect(repositorio.criarLugar(novoLugar)).resolves.toBeNull();

            const lugar = await repositorio.recuperarLugar({ id: lugarId });
            expect(lugar).toMatchObject({
              presoPorNome: membro.rows[0].usuarioNome,
              privadoAutorId: usuarioId,
              dosJogadores: true,
              rotacao: -1.5,
              nota: { titulo: 'Trava', quadroOrigem: quadro },
              documento: null,
              pagina: null,
            });

            // Lugar anterior à 0043: sem registro de quem prendeu.
            await transacao.raw('UPDATE quadro_lugar SET usuario_autor_id = NULL WHERE id = ?', [
              lugarId,
            ]);
            await expect(repositorio.recuperarLugar({ id: lugarId })).resolves.toMatchObject({
              presoPorNome: null,
            });

            // Quem não é autor não grava numa nota privada.
            await expect(
              repositorio.alterarNota({
                id: notaId,
                titulo: 'Invasão',
                conteudoMarkdown: '',
                privado: false,
                usuarioEditorId: usuarioId + 1_000_000,
              }),
            ).resolves.toBe(false);
            await expect(
              repositorio.alterarNota({
                id: notaId,
                titulo: 'Trava',
                conteudoMarkdown: 'x',
                privado: true,
                usuarioEditorId: usuarioId,
              }),
            ).resolves.toBe(true);

            // Fios e remoção pelo item rodam o SQL real.
            const outraNotaId = await repositorio.criarNota({
              campanhaId,
              quadroOrigem: quadro,
              usuarioAutorId: usuarioId,
              titulo: 'Outra',
              conteudoMarkdown: '',
              privado: false,
            });
            const outroLugarId = (await repositorio.criarLugar({
              ...novoLugar,
              itemId: outraNotaId,
            })) as number;
            const fioId = await repositorio.criarFio({
              campanhaId,
              quadro,
              lugarOrigemId: lugarId,
              lugarDestinoId: outroLugarId,
              rotulo: null,
              duvida: true,
              ancoraOrigem: {
                tipo: QuadroAncoraTipoEnum.TRECHO,
                citacao: "disse: 'saí' :cedo",
                indiceBloco: 3,
              },
            });
            await repositorio.alterarFio({ id: fioId, rotulo: null, duvida: true, ancoraOrigem: null });
            await expect(repositorio.recuperarFio({ id: fioId })).resolves.toMatchObject({
              ancoraOrigem: { citacao: "disse: 'saí' :cedo", indiceBloco: 3 },
              origemPrivadoAutorId: usuarioId,
              destinoPrivadoAutorId: null,
              origemOculta: false,
              destinoOculta: false,
            });
            // Some o fio que chega ao item e o que sai dele; o que liga outros dois lugares fica.
            const terceiraNotaId = await repositorio.criarNota({
              campanhaId,
              quadroOrigem: quadro,
              usuarioAutorId: usuarioId,
              titulo: 'Terceira',
              conteudoMarkdown: '',
              privado: false,
            });
            const terceiroLugarId = (await repositorio.criarLugar({
              ...novoLugar,
              itemId: terceiraNotaId,
            })) as number;
            const fioSimples = { campanhaId, quadro, rotulo: null, duvida: false, ancoraOrigem: null };
            const fioQueSaiId = await repositorio.criarFio({
              ...fioSimples,
              lugarOrigemId: outroLugarId,
              lugarDestinoId: terceiroLugarId,
            });
            const fioAlheioId = await repositorio.criarFio({
              ...fioSimples,
              lugarOrigemId: lugarId,
              lugarDestinoId: terceiroLugarId,
            });
            await repositorio.excluirLugaresDoItem({
              tipoItem: TipoQuadroItemEnum.NOTA,
              itemId: outraNotaId,
            });
            await expect(repositorio.recuperarFio({ id: fioId })).resolves.toBeNull();
            await expect(repositorio.recuperarLugar({ id: outroLugarId })).resolves.toBeNull();
            await expect(repositorio.recuperarFio({ id: fioQueSaiId })).resolves.toBeNull();
            await expect(repositorio.recuperarFio({ id: fioAlheioId })).resolves.not.toBeNull();

            // Violações em savepoint, para a transação externa continuar utilizável.
            const violar = (sql: string) =>
              transacao.transaction((salvaguarda) => salvaguarda.raw(sql, { lugarId }));
            await expect(
              violar(`UPDATE quadro_lugar SET documento_id = (SELECT MIN(id) FROM documento)
                      WHERE id = :lugarId AND (SELECT MIN(id) FROM documento) IS NOT NULL`)
                .then(() =>
                  violar('UPDATE quadro_lugar SET quadro_nota_id = NULL WHERE id = :lugarId'),
                ),
            ).rejects.toThrow(/chk_quadro_lugar_uma_referencia|referência incompatível/);
            await expect(
              violar(`UPDATE quadro_lugar SET tipo_quadro_item_id =
                        (SELECT id FROM tipo_quadro_item WHERE codigo = 'PAGINA')
                      WHERE id = :lugarId`),
            ).rejects.toThrow(/referência incompatível/);
            await expect(
              violar('UPDATE quadro_lugar SET rotacao = 4 WHERE id = :lugarId'),
            ).rejects.toThrow(/chk_quadro_lugar_rotacao/);

            // Páginas: onde moram, soltas, e as duas trocas de privacidade, no SQL real.
            const paginas = new PaginaCadernoRepository(conexao);
            const pagina = await paginas.criarPagina({
              campanhaId,
              usuarioAutorId: usuarioId,
              titulo: 'Folha',
              conteudoMarkdown: 'texto',
            });
            const lida = await repositorio.recuperarPagina({ id: pagina.id });
            expect(lida).toMatchObject({ campanhaId, privado: true, usuarioAutorId: usuarioId });
            const consulta = { campanhaId, quadro: lida!.quadroOrigem };
            const soltas = async () =>
              (await repositorio.listarPaginasSoltas(consulta)).map((item) => item.id);
            await expect(soltas()).resolves.toContain(pagina.id);
            await repositorio.criarLugar({
              ...novoLugar,
              quadro: lida!.quadroOrigem,
              tipoItem: TipoQuadroItemEnum.PAGINA,
              itemId: pagina.id,
              rotacao: 0,
            });
            await expect(soltas()).resolves.not.toContain(pagina.id);

            await expect(
              paginas.compartilharPagina({
                id: pagina.id,
                estadoColaborativo: Buffer.from([0, 0]),
                updatedDate: '2000-01-01T00:00:00.000000Z',
              }),
            ).resolves.toBe(false);
            await expect(
              paginas.compartilharPagina({
                id: pagina.id,
                estadoColaborativo: Buffer.from([0, 0]),
                updatedDate: pagina.updatedDate,
              }),
            ).resolves.toBe(true);
            await repositorio.travarQuadro({ campanhaId, quadro });
            await expect(repositorio.recuperarPagina({ id: pagina.id })).resolves.toMatchObject({
              privado: false,
              usuarioAutorId: null,
              quadroOrigem: TipoQuadroEnum.JOGADOR,
            });
            await expect(
              paginas.privarPagina({ id: pagina.id, usuarioAutorId: usuarioId }),
            ).resolves.toBe(true);
            await expect(
              paginas.privarPagina({ id: pagina.id, usuarioAutorId: usuarioId }),
            ).resolves.toBe(false);

            // Tirado do quadro, o item pode ser preso de novo.
            await repositorio.removerLugar({ id: lugarId });
            await expect(repositorio.listarNotasSoltas({ campanhaId, quadro })).resolves.toEqual(
              expect.arrayContaining([expect.objectContaining({ id: notaId })]),
            );
            await expect(repositorio.criarLugar(novoLugar)).resolves.toEqual(expect.any(Number));
          });
          throw desfazer;
        }),
      ).rejects.toBe(desfazer);
    } finally {
      await conexao.destroy();
    }
  });
});
