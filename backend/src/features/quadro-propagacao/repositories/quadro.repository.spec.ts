import { TipoQuadroEnum, TipoQuadroItemEnum } from '@contratados-rpg/shared/enums';
import type { Knex } from 'knex';
import { describe, expect, it, vi } from 'vitest';
import { QuadroRepository } from './quadro.repository';

type Chamada = [string, Record<string, unknown>];

function criarRepositorio(linhas: unknown[] = []) {
  const raw = vi.fn().mockResolvedValue({ rows: linhas, rowCount: linhas.length });
  return { raw, repositorio: new QuadroRepository({ raw } as unknown as Knex) };
}

describe('QuadroRepository', () => {
  it.each([
    [TipoQuadroItemEnum.NOTA, { notaId: 9, documentoId: null, paginaId: null }],
    [TipoQuadroItemEnum.DOCUMENTO, { notaId: null, documentoId: 9, paginaId: null }],
    [TipoQuadroItemEnum.PAGINA, { notaId: null, documentoId: null, paginaId: 9 }],
  ])('prende %s preenchendo exatamente uma referência', async (tipoItem, referencias) => {
    const { raw, repositorio } = criarRepositorio([{ id: 1 }]);

    await repositorio.criarLugar({
      campanhaId: 5,
      quadro: TipoQuadroEnum.JOGADOR,
      tipoItem,
      itemId: 9,
      posicaoX: 0,
      posicaoY: 0,
      largura: 250,
      rotacao: 0,
      categoriaId: null,
      usuarioAutorId: 3,
    });

    const [sql, parametros] = raw.mock.calls[0] as Chamada;
    expect(sql).toContain('INSERT INTO quadro_lugar');
    expect(sql).not.toContain('VALUES');
    expect(sql).not.toContain('DEFAULT');
    expect(sql).toContain('ON CONFLICT DO NOTHING');
    expect(sql).toContain('usuario_autor_id');
    expect(parametros).toMatchObject({ ...referencias, usuarioAutorId: 3 });
  });

  it('o segundo lugar ativo do mesmo item no quadro devolve null (índice único)', async () => {
    const { repositorio } = criarRepositorio([]);
    await expect(
      repositorio.criarLugar({
        campanhaId: 5,
        quadro: TipoQuadroEnum.MESTRE,
        tipoItem: TipoQuadroItemEnum.NOTA,
        itemId: 9,
        posicaoX: 0,
        posicaoY: 0,
        largura: 250,
        rotacao: 0,
        categoriaId: null,
        usuarioAutorId: 3,
      }),
    ).resolves.toBeNull();
  });

  it('a leitura dos lugares filtra excluídos e calcula o privado no SQL', async () => {
    const { raw, repositorio } = criarRepositorio();

    await repositorio.listarLugares({ campanhaId: 5, quadro: TipoQuadroEnum.JOGADOR });

    const [sql] = raw.mock.calls[0] as Chamada;
    for (const tabela of ['quadro_lugar', 'quadro_nota', 'documento', 'pagina_caderno']) {
      expect(sql).toContain(`${tabela}.is_deleted = false`);
    }
    expect(sql).toContain('AS "privadoAutorId"');
    expect(sql).toContain('AS "presoPorNome"');
    expect(sql).toContain('AS "presoPeloMestre"');
    expect(sql).toContain('AS "linhaZonaId"');
    expect(sql).toContain('END AS quando');
    expect(sql).toContain('COALESCE(quadro_nota.id, documento.id, pagina_caderno.id) IS NOT NULL');
  });

  it('a gravação da nota não deixa quem não é autor mudar o "Só eu vejo"', async () => {
    const { raw, repositorio } = criarRepositorio([]);

    await expect(
      repositorio.alterarNota({
        id: 1,
        titulo: 't',
        conteudoMarkdown: '',
        privado: false,
        usuarioEditorId: 3,
      }),
    ).resolves.toBe(false);

    const [sql] = raw.mock.calls[0] as Chamada;
    expect(sql).toContain('CASE WHEN usuario_autor_id = :usuarioEditorId');
    expect(sql).toContain('(usuario_autor_id = :usuarioEditorId OR privado = false)');
  });

  it('página privada de quem saiu da campanha não é lida, como no Caderno', async () => {
    const { raw, repositorio } = criarRepositorio();

    await repositorio.listarLugares({ campanhaId: 5, quadro: TipoQuadroEnum.JOGADOR });

    expect((raw.mock.calls[0] as Chamada)[0]).toContain('membro_autor.is_deleted = false');
  });

  it('os fios só saem com as duas pontas ativas', async () => {
    const { raw, repositorio } = criarRepositorio();

    await repositorio.listarFios({ campanhaId: 5, quadro: TipoQuadroEnum.MESTRE });

    const [sql] = raw.mock.calls[0] as Chamada;
    expect(sql).toContain('origem.is_deleted = false');
    expect(sql).toContain('destino.is_deleted = false');
    expect(sql).toContain('quadro_fio.is_deleted = false');
  });

  it('excluir categoria deixa os lugares sem categoria, sem DELETE físico', async () => {
    const { raw, repositorio } = criarRepositorio();

    await repositorio.excluirCategoria({ id: 3 });

    const sqls = raw.mock.calls.map((chamada) => (chamada as Chamada)[0]);
    expect(sqls[0]).toContain('SET quadro_categoria_id = NULL');
    expect(sqls[1]).toContain('SET is_deleted = true');
    expect(sqls.join(' ')).not.toContain('DELETE FROM');
  });
});
