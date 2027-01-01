import type { CalendarioEventoInternoListarDto } from '@contratados-rpg/shared/dtos/calendario';
import { TipoCalendarioAnexoEnum } from '@contratados-rpg/shared/enums';
import knex, { type Knex } from 'knex';
import { describe, expect, it } from 'vitest';
import configuracao from '../../../knexfile';
import { transactionContext } from '../../database/transaction.service';
import { CalendarioAnexoRepository } from './repositories/calendario-anexo.repository';
import { CampanhaRepository } from '../campanha/repositories/campanha.repository';
import { CalendarioEventoRepository } from './repositories/calendario-evento.repository';

/**
 * Travas do schema e do SQL do calendário (migration 0047) no PostgreSQL local, que os repositórios
 * dublados não alcançam. Exige um banco migrado e populado (`db:seed:dev`); tudo é desfeito no fim.
 * Rodar com `TESTAR_POSTGRES_CALENDARIO=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_CALENDARIO === '1')('calendário no PostgreSQL local', () => {
  it('eventos, janela, ocultos, anexos e travas do schema', async () => {
    const parametros = configuracao.connection as Knex.PgConnectionConfig;
    expect(['localhost', '127.0.0.1', '::1']).toContain(parametros.host);
    const conexao = knex(configuracao);
    const eventos = new CalendarioEventoRepository(conexao);
    const anexos = new CalendarioAnexoRepository(conexao);
    const campanhas = new CampanhaRepository(conexao);
    const desfazer = new Error('desfazer');
    const listarEventos = (filtro: CalendarioEventoInternoListarDto) => eventos.listar(filtro);

    try {
      await expect(
        conexao.transaction(async (transacao) => {
          await transactionContext.run(transacao, async () => {
            const consulta = async <T>(sql: string, parametrosSql: readonly Knex.RawBinding[] = []): Promise<T[]> =>
              (await transacao.raw<{ rows: T[] }>(sql, parametrosSql)).rows;
            const [membro] = await consulta<{ campanhaId: number; usuarioId: number }>(
              `SELECT campanha_id AS "campanhaId", usuario_id AS "usuarioId"
               FROM campanha_membro WHERE is_deleted = false LIMIT 1`,
            );
            const { campanhaId, usuarioId } = membro;
            const [documento] = await consulta<{ id: number; revelado: boolean }>(
              `SELECT id, revelado FROM documento
               WHERE campanha_id = ? AND is_deleted = false ORDER BY id LIMIT 1`,
              [campanhaId],
            );

            // "Hoje": DATE sai como texto, sem fuso.
            expect(await campanhas.recuperarCalendarioHoje({ campanhaId })).toBeNull();
            await campanhas.alterarCalendarioHoje({ campanhaId, hojeData: '2026-03-08' });
            expect(await campanhas.recuperarCalendarioHoje({ campanhaId })).toBe('2026-03-08');
            await campanhas.alterarCalendarioHoje({ campanhaId, hojeData: null });
            expect(await campanhas.recuperarCalendarioHoje({ campanhaId })).toBeNull();

            const base = { campanhaId, usuarioAutorId: usuarioId, descricao: null, cor: '#aabbcc' };
            const { id: umDia } = await eventos.criar({
              ...base, titulo: 'Um dia', inicioData: '2026-03-10', fimData: null, oculto: false,
            });
            const { id: faixa } = await eventos.criar({
              ...base, titulo: 'Faixa', inicioData: '2026-02-27', fimData: '2026-03-03', oculto: false,
            });
            const { id: oculto } = await eventos.criar({
              ...base, titulo: 'Oculto', inicioData: '2026-03-10', fimData: '2026-03-12', oculto: true,
            });

            const janela = { campanhaId, inicioData: '2026-03-01', fimData: '2026-03-31' };
            const publicos = await listarEventos({ ...janela, incluiOcultos: false });
            expect(publicos.map((evento) => evento.id)).toEqual([faixa, umDia]);
            expect(publicos[0]).toMatchObject({
              inicioData: '2026-02-27', fimData: '2026-03-03', cor: '#aabbcc',
            });
            expect(publicos[1].fimData).toBeNull();
            const todos = await listarEventos({ ...janela, incluiOcultos: true });
            expect(todos.map((evento) => evento.id)).toContain(oculto);
            // Janela que só encosta no último dia da faixa (inclusivo) e fora dela.
            const encosta = await listarEventos({
              campanhaId, inicioData: '2026-03-03', fimData: '2026-03-03', incluiOcultos: false,
            });
            expect(encosta.map((evento) => evento.id)).toEqual([faixa]);
            expect(
              await listarEventos({
                campanhaId, inicioData: '2026-03-04', fimData: '2026-03-09', incluiOcultos: true,
              }),
            ).toEqual([]);

            await eventos.alterar({
              id: umDia, titulo: 'Novo', descricao: 'd', inicioData: '2026-03-11', fimData: '2026-03-11', cor: '#112233',
            });
            expect(await eventos.recuperar({ id: umDia })).toMatchObject({
              titulo: 'Novo', inicioData: '2026-03-11', fimData: '2026-03-11', cor: '#112233',
            });

            // Travas do schema.
            const inserir = (titulo: string, inicio: string, fim: string | null, cor: string) =>
              consulta(
                `INSERT INTO calendario_evento
                   (campanha_id, usuario_autor_id, titulo, inicio_data, fim_data, cor, oculto,
                    created_date, updated_date, is_deleted)
                 SELECT ?, ?, ?, ?::date, ?::date, ?, false, NOW(), NOW(), false`,
                [campanhaId, usuarioId, titulo, inicio, fim, cor],
              );
            const recusa = async (disparar: () => Promise<unknown>) => {
              await transacao.raw('SAVEPOINT trava');
              await expect(disparar()).rejects.toThrow();
              await transacao.raw('ROLLBACK TO SAVEPOINT trava');
            };
            await recusa(() => inserir('x', '2026-03-05', '2026-03-04', '#aabbcc'));
            await recusa(() => inserir('x', '2026-03-05', '2029-12-31', '#aabbcc'));
            await recusa(() => inserir('x', '2026-03-05', null, '#AABBCC'));
            await recusa(() => inserir('x', '2026-03-05', null, 'azul'));
            await recusa(() => inserir('   ', '2026-03-05', null, '#aabbcc'));

            // Anexos: um por (lugar, alvo), exatamente um lugar e um alvo.
            const lugarDia = { campanhaId, eventoId: null, anexoData: '2026-03-10' };
            const novoAnexo = (lugar: { eventoId: number | null; anexoData: string | null }) =>
              anexos.criarAnexo({
                campanhaId,
                usuarioAutorId: usuarioId,
                tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
                documentoId: documento.id,
                paginaCadernoId: null,
                ...lugar,
              });
            const noDia = await novoAnexo({ eventoId: null, anexoData: '2026-03-10' });
            const noEvento = await novoAnexo({ eventoId: faixa, anexoData: null });
            await recusa(() => novoAnexo({ eventoId: null, anexoData: '2026-03-10' }));
            await recusa(() => novoAnexo({ eventoId: faixa, anexoData: '2026-03-10' }));
            await recusa(() => novoAnexo({ eventoId: null, anexoData: null }));
            await recusa(() =>
              anexos.criarAnexo({
                campanhaId, usuarioAutorId: usuarioId, tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
                eventoId: null, anexoData: '2026-03-11', documentoId: documento.id, paginaCadernoId: 999999,
              }),
            );

            expect(await anexos.existeAnexoDoLugar({ ...lugarDia, documentoId: documento.id, paginaCadernoId: null })).toBe(true);
            expect(await anexos.existeAnexoDoLugar({ ...lugarDia, anexoData: '2026-03-20', documentoId: documento.id, paginaCadernoId: null })).toBe(false);
            expect(await anexos.contarAnexosDoLugar(lugarDia)).toBe(1);
            // Alvo apagado não conta para o teto de 20.
            await transacao.raw('UPDATE documento SET is_deleted = true WHERE id = ?', [documento.id]);
            expect(await anexos.contarAnexosDoLugar(lugarDia)).toBe(0);
            await transacao.raw('UPDATE documento SET is_deleted = false WHERE id = ?', [documento.id]);

            const listados = await anexos.listarAnexos({ ...janela, eventoIds: [faixa] });
            expect(listados.map((anexo) => anexo.id).sort()).toEqual([noDia, noEvento].sort());
            expect(listados.find((anexo) => anexo.id === noDia)).toMatchObject({
              tipo: 'DOCUMENTO', anexoData: '2026-03-10', eventoId: null,
              documentoId: documento.id, documentoRevelado: documento.revelado,
            });
            // Sem os ids do acontecimento (ex.: não o vê), o anexo preso a ele não vem.
            const semEvento = await anexos.listarAnexos({ ...janela, eventoIds: [] });
            expect(semEvento.map((anexo) => anexo.id)).toContain(noDia);
            expect(semEvento.map((anexo) => anexo.id)).not.toContain(noEvento);

            // Alvo: de outra campanha ou inexistente não resolve.
            expect(await anexos.recuperarAlvo({ campanhaId, documentoId: documento.id, paginaCadernoId: null }))
              .toMatchObject({ documentoId: documento.id, alvoTitulo: expect.any(String) as string });
            expect(await anexos.recuperarAlvo({ campanhaId, documentoId: 999999, paginaCadernoId: null })).toBeNull();
            expect(await anexos.recuperarAlvo({ campanhaId: campanhaId + 1000, documentoId: documento.id, paginaCadernoId: null })).toBeNull();

            // Páginas do Caderno: privada (com autor) e do esquadrão (sem autor).
            const inserirPagina = async (tipo: string, autorId: number | null) =>
              (
                await consulta<{ id: number }>(
                  `INSERT INTO pagina_caderno
                     (campanha_id, tipo_pagina_caderno_id, usuario_autor_id, titulo, conteudo_markdown,
                      estado_colaborativo, created_date, updated_date, is_deleted)
                   SELECT ?, tipo_pagina_caderno.id, ?, ?, '', ?, NOW(), NOW(), false
                   FROM tipo_pagina_caderno WHERE tipo_pagina_caderno.codigo = ?
                   RETURNING id`,
                  [campanhaId, autorId, `Página ${tipo}`, autorId === null ? Buffer.from([0]) : null, tipo],
                )
              )[0].id;
            const paginaPrivada = await inserirPagina('PRIVADA', usuarioId);
            const paginaEsquadrao = await inserirPagina('ESQUADRAO', null);
            const anexoPagina = (paginaCadernoId: number, anexoData: string) =>
              anexos.criarAnexo({
                campanhaId, usuarioAutorId: usuarioId, tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
                eventoId: null, anexoData, documentoId: null, paginaCadernoId,
              });
            const anexoPrivada = await anexoPagina(paginaPrivada, '2026-03-15');
            const anexoEsquadrao = await anexoPagina(paginaEsquadrao, '2026-03-16');
            const paginas = await anexos.listarAnexos({ ...janela, eventoIds: [] });
            expect(paginas.find((anexo) => anexo.id === anexoPrivada)).toMatchObject({
              tipo: 'PAGINA_CADERNO', paginaTipo: 'PRIVADA', paginaAutorId: usuarioId,
              paginaAutorNome: expect.any(String) as string, alvoTitulo: 'Página PRIVADA', documentoId: null,
            });
            expect(paginas.find((anexo) => anexo.id === anexoEsquadrao)).toMatchObject({
              paginaTipo: 'ESQUADRAO', paginaAutorId: null, paginaAutorNome: null,
            });
            expect(await anexos.recuperarAlvo({ campanhaId, documentoId: null, paginaCadernoId: paginaEsquadrao }))
              .toMatchObject({ paginaTipo: 'ESQUADRAO', alvoTitulo: 'Página ESQUADRAO' });
            // Quem avisa uma página que mudou: o dia avisa a mesa; o acontecimento oculto, só o mestre.
            const paginaSoNoOculto = await inserirPagina('ESQUADRAO', null);
            await anexos.criarAnexo({
              campanhaId, usuarioAutorId: usuarioId, tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
              eventoId: oculto, anexoData: null, documentoId: null, paginaCadernoId: paginaSoNoOculto,
            });
            const semAnexo = await inserirPagina('ESQUADRAO', null);
            expect(await anexos.recuperarVisibilidadeDaPagina({ paginaCadernoId: paginaEsquadrao }))
              .toEqual({ publico: true, oculto: false });
            expect(await anexos.recuperarVisibilidadeDaPagina({ paginaCadernoId: paginaSoNoOculto }))
              .toEqual({ publico: false, oculto: true });
            expect(await anexos.recuperarVisibilidadeDaPagina({ paginaCadernoId: semAnexo }))
              .toEqual({ publico: false, oculto: false });
            await transacao.raw('UPDATE pagina_caderno SET is_deleted = true WHERE id = ?', [paginaPrivada]);
            expect((await anexos.listarAnexos({ ...janela, eventoIds: [] })).map((anexo) => anexo.id))
              .not.toContain(anexoPrivada);

            // Alvo apagado (soft delete): o anexo some da resposta, não aparece bloqueado.
            await transacao.raw('UPDATE documento SET is_deleted = true WHERE id = ?', [documento.id]);
            expect((await anexos.listarAnexos({ ...janela, eventoIds: [faixa] })).map((anexo) => anexo.id))
              .not.toEqual(expect.arrayContaining([noDia]));
            expect((await anexos.listarAnexos({ ...janela, eventoIds: [faixa] })).map((anexo) => anexo.id))
              .not.toContain(noEvento);
            await transacao.raw('UPDATE documento SET is_deleted = false WHERE id = ?', [documento.id]);

            // Excluir o acontecimento leva os anexos presos a ele; o do dia fica.
            await anexos.excluirAnexosDoEvento({ eventoId: faixa });
            await eventos.excluir({ id: faixa });
            expect(await eventos.recuperar({ id: faixa })).toBeNull();
            const restantes = (await anexos.listarAnexos({ ...janela, eventoIds: [] })).map((anexo) => anexo.id);
            expect(restantes).toContain(noDia);
            expect(restantes).not.toContain(noEvento);
            await anexos.excluirAnexo({ id: noDia });
            expect(await anexos.recuperarAnexo({ id: noDia })).toBeNull();
          });
          throw desfazer;
        }),
      ).rejects.toBe(desfazer);
    } finally {
      await conexao.destroy();
    }
  });
});
