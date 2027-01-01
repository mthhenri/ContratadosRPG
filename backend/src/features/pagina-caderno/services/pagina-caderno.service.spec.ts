import type { PaginaCadernoInternoRecuperadaDto } from '@contratados-rpg/shared/dtos/pagina-caderno';
import {
  BuscaCampanhaFonteEnum,
  TipoCampanhaMembroPapelEnum,
  TipoUsuarioEnum,
} from '@contratados-rpg/shared/enums';
import { PaginatedResult } from '@contratados-rpg/shared/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as Y from 'yjs';

import {
  BusinessException,
  ResourceConflictException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../../core/exceptions';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import type { CampanhaRepository } from '../../campanha/repositories/campanha.repository';
import type { PaginaCadernoRepository } from '../repositories/pagina-caderno.repository';
import { PaginaCadernoService } from './pagina-caderno.service';

interface PaginaRepositorioDublado {
  criarPagina: ReturnType<typeof vi.fn>;
  listarPaginas: ReturnType<typeof vi.fn>;
  recuperarPagina: ReturnType<typeof vi.fn>;
  alterarPagina: ReturnType<typeof vi.fn>;
  excluirPagina: ReturnType<typeof vi.fn>;
  buscarCampanha: ReturnType<typeof vi.fn>;
  criarPaginaEsquadrao: ReturnType<typeof vi.fn>;
  listarPaginasEsquadrao: ReturnType<typeof vi.fn>;
  recuperarPaginaEsquadrao: ReturnType<typeof vi.fn>;
  alterarPaginaEsquadrao: ReturnType<typeof vi.fn>;
  excluirPaginaEsquadrao: ReturnType<typeof vi.fn>;
  privarPagina: ReturnType<typeof vi.fn>;
  compartilharPagina: ReturnType<typeof vi.fn>;
}

interface CampanhaGatewayDublado {
  emitirPaginaEsquadraoCriada: ReturnType<typeof vi.fn>;
  emitirPaginaEsquadraoAlterada: ReturnType<typeof vi.fn>;
  emitirPaginaEsquadraoExcluida: ReturnType<typeof vi.fn>;
}

interface CampanhaRepositorioDublado {
  recuperarMembro: ReturnType<typeof vi.fn>;
}

interface CampanhaServicoDublado {
  ehEspectador: ReturnType<typeof vi.fn>;
}

const usuarioAutor: JwtPayload = {
  sub: 7,
  login: 'agente.autor',
  tipo: TipoUsuarioEnum.NORMAL,
  tokenVersao: 1,
};
const usuarioMestre: JwtPayload = {
  sub: 11,
  login: 'mestre',
  tipo: TipoUsuarioEnum.NORMAL,
  tokenVersao: 1,
};
const outroJogador: JwtPayload = {
  sub: 22,
  login: 'outro.jogador',
  tipo: TipoUsuarioEnum.NORMAL,
  tokenVersao: 1,
};
const paginaPersistida: PaginaCadernoInternoRecuperadaDto = {
  id: 9,
  campanhaId: 3,
  usuarioAutorId: 7,
  autorNome: 'Agente Autor',
  tipo: 'PRIVADA' as never,
  estadoColaborativo: null,
  titulo: 'Relatório',
  conteudoMarkdown: 'Texto',
  createdDate: '2026-08-14T12:00:00.000Z',
  updatedDate: '2026-08-14T12:00:00.000Z',
};

describe('PaginaCadernoService', () => {
  let paginaRepositorio: PaginaRepositorioDublado;
  let campanhaRepositorio: CampanhaRepositorioDublado;
  let service: PaginaCadernoService;
  let campanhaGateway: CampanhaGatewayDublado;
  let campanhaServico: CampanhaServicoDublado;
  let quadro: Record<string, ReturnType<typeof vi.fn>>;
  let calendario: { anunciarMudancaDePagina: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    paginaRepositorio = {
      criarPagina: vi.fn(),
      listarPaginas: vi.fn(),
      recuperarPagina: vi.fn(),
      alterarPagina: vi.fn(),
      excluirPagina: vi.fn(),
      buscarCampanha: vi.fn(),
      criarPaginaEsquadrao: vi.fn(),
      listarPaginasEsquadrao: vi.fn(),
      recuperarPaginaEsquadrao: vi.fn(),
      alterarPaginaEsquadrao: vi.fn(),
      excluirPaginaEsquadrao: vi.fn(),
      privarPagina: vi.fn().mockResolvedValue(true),
      compartilharPagina: vi.fn().mockResolvedValue(true),
    };
    quadro = {
      prepararRemocaoItem: vi.fn().mockResolvedValue(vi.fn()),
      prenderPaginaNova: vi.fn(),
      anunciarPagina: vi.fn(),
      privarPagina: vi.fn(),
      compartilharPagina: vi.fn(),
      limparCitacoesAusentes: vi.fn(),
    };
    calendario = { anunciarMudancaDePagina: vi.fn().mockResolvedValue(undefined) };
    campanhaRepositorio = { recuperarMembro: vi.fn() };
    campanhaGateway = {
      emitirPaginaEsquadraoCriada: vi.fn(),
      emitirPaginaEsquadraoAlterada: vi.fn(),
      emitirPaginaEsquadraoExcluida: vi.fn(),
    };
    campanhaServico = {
      ehEspectador: vi.fn(({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === TipoCampanhaMembroPapelEnum.ESPECTADOR),
    };
    service = new PaginaCadernoService(
      paginaRepositorio as unknown as PaginaCadernoRepository,
      campanhaRepositorio as unknown as CampanhaRepository,
      campanhaServico as never,
      campanhaGateway as never,
      quadro as never,
      { execute: (operacao: () => Promise<unknown>) => operacao() } as never,
      calendario as never,
    );
  });

  it('membro cria a página do Esquadrão e só emite após persistir', async () => {
    const paginaEsquadrao = {
      ...paginaPersistida,
      usuarioAutorId: null,
      autorNome: null,
      tipo: 'ESQUADRAO' as never,
      estadoColaborativo: new Uint8Array([1]),
    };
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });
    paginaRepositorio.criarPaginaEsquadrao.mockResolvedValue(paginaEsquadrao);

    const resultado = await service.criarPaginaEsquadrao(
      { campanhaId: 3, titulo: 'Plano compartilhado' },
      usuarioAutor,
    );

    expect(resultado.pagina.tipo).toBe('ESQUADRAO');
    expect(paginaRepositorio.criarPaginaEsquadrao).toHaveBeenCalledWith(
      expect.objectContaining({ campanhaId: 3, titulo: 'Plano compartilhado' }),
    );
    expect(campanhaGateway.emitirPaginaEsquadraoCriada).toHaveBeenCalledWith(
      expect.objectContaining({ campanhaId: 3, id: 9 }),
    );
  });

  it('recusa a exclusão do Esquadrão por jogador e aceita pelo mestre', async () => {
    const paginaEsquadrao = {
      ...paginaPersistida,
      usuarioAutorId: null,
      autorNome: null,
      tipo: 'ESQUADRAO' as never,
      estadoColaborativo: new Uint8Array([1]),
    };
    paginaRepositorio.recuperarPaginaEsquadrao.mockResolvedValue(paginaEsquadrao);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    await expect(service.excluirPaginaEsquadrao({ id: 9 }, usuarioAutor)).rejects.toBeInstanceOf(
      UnauthorizedAccessException,
    );
    expect(paginaRepositorio.excluirPaginaEsquadrao).not.toHaveBeenCalled();

    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.MESTRE,
    });
    await service.excluirPaginaEsquadrao({ id: 9 }, usuarioMestre);
    expect(paginaRepositorio.excluirPaginaEsquadrao).toHaveBeenCalledWith({ id: 9 });
  });

  it('cria página para o próprio membro e a devolve editável', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });
    paginaRepositorio.criarPagina.mockResolvedValue(paginaPersistida);

    const resultado = await service.criarPagina(
      { campanhaId: 3, titulo: '  Relatório  ', conteudoMarkdown: 'Texto' },
      usuarioAutor,
    );

    expect(resultado).toEqual({
      id: 9,
      campanhaId: 3,
      usuarioAutorId: 7,
      autorNome: 'Agente Autor',
      tipo: 'PRIVADA',
      titulo: 'Relatório',
      conteudoMarkdown: 'Texto',
      somenteLeitura: false,
      createdDate: '2026-08-14T12:00:00.000Z',
      updatedDate: '2026-08-14T12:00:00.000Z',
    });
    expect(paginaRepositorio.criarPagina).toHaveBeenCalledWith({
      campanhaId: 3,
      usuarioAutorId: 7,
      titulo: 'Relatório',
      conteudoMarkdown: 'Texto',
    });
  });

  it.each([
    ['', 'Título da página é obrigatório'],
    [' '.repeat(2), 'Título da página é obrigatório'],
    ['x'.repeat(121), 'Título da página deve ter no máximo 120 caracteres'],
  ])('recusa título inválido sem escrever: %j', async (titulo, mensagem) => {
    try {
      await service.criarPagina({ campanhaId: 3, titulo, conteudoMarkdown: '' }, usuarioAutor);
      expect.fail('A criação deveria ter sido recusada');
    } catch (erro) {
      expect(erro).toBeInstanceOf(BusinessException);
      expect((erro as BusinessException).getResponse()).toMatchObject({ mensagem });
    }
    expect(paginaRepositorio.criarPagina).not.toHaveBeenCalled();
  });

  it('recusa Markdown acima do limite sem escrever', async () => {
    await expect(
      service.criarPagina(
        { campanhaId: 3, titulo: 'Página', conteudoMarkdown: 'x'.repeat(100_001) },
        usuarioAutor,
      ),
    ).rejects.toBeInstanceOf(BusinessException);
    expect(paginaRepositorio.criarPagina).not.toHaveBeenCalled();
  });

  it('mestre lista o caderno de um jogador ativo', async () => {
    campanhaRepositorio.recuperarMembro
      .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE })
      .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
    paginaRepositorio.listarPaginas.mockResolvedValue([{ ...paginaPersistida }]);

    const resultado = await service.listarPaginasMembro(
      { campanhaId: 3, usuarioId: 7 },
      usuarioMestre,
    );

    expect(resultado).toHaveLength(1);
    expect(paginaRepositorio.listarPaginas).toHaveBeenCalledWith({
      campanhaId: 3,
      usuarioAutorId: 7,
    });
  });

  it('jogador não lista caderno alheio', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    await expect(
      service.listarPaginasMembro({ campanhaId: 3, usuarioId: 7 }, outroJogador),
    ).rejects.toBeInstanceOf(UnauthorizedAccessException);
    expect(paginaRepositorio.listarPaginas).not.toHaveBeenCalled();
  });

  it('autor abre a própria página em modo editável', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    const resultado = await service.recuperarPagina({ id: 9 }, usuarioAutor);

    expect(resultado.somenteLeitura).toBe(false);
  });

  it('mestre abre página de jogador somente para leitura', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.MESTRE,
    });

    const resultado = await service.recuperarPagina({ id: 9 }, usuarioMestre);

    expect(resultado.somenteLeitura).toBe(true);
    expect(resultado.conteudoMarkdown).toBe('Texto');
  });

  it('outro jogador não abre página alheia', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    await expect(service.recuperarPagina({ id: 9 }, outroJogador)).rejects.toBeInstanceOf(
      UnauthorizedAccessException,
    );
  });

  it('mestre não altera página de jogador', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.MESTRE,
    });

    await expect(
      service.alterarPagina(
        { id: 9, titulo: 'Mudança', conteudoMarkdown: '', updatedDate: paginaPersistida.updatedDate },
        usuarioMestre,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedAccessException);
    expect(paginaRepositorio.alterarPagina).not.toHaveBeenCalled();
  });

  it('autor recebe conflito sem perder silenciosamente a versão persistida', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });
    paginaRepositorio.alterarPagina.mockResolvedValue(null);

    await expect(
      service.alterarPagina(
        { id: 9, titulo: 'Mudança', conteudoMarkdown: '', updatedDate: paginaPersistida.updatedDate },
        usuarioAutor,
      ),
    ).rejects.toBeInstanceOf(ResourceConflictException);
  });

  it('mestre não exclui página de jogador', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.MESTRE,
    });

    await expect(service.excluirPagina({ id: 9 }, usuarioMestre)).rejects.toBeInstanceOf(
      UnauthorizedAccessException,
    );
    expect(paginaRepositorio.excluirPagina).not.toHaveBeenCalled();
  });

  it('autor exclui logicamente a própria página', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    await service.excluirPagina({ id: 9 }, usuarioAutor);

    expect(paginaRepositorio.excluirPagina).toHaveBeenCalledWith({ id: 9 });
    // O anexo do calendário para a página apagada some para a mesa.
    expect(calendario.anunciarMudancaDePagina).toHaveBeenCalledWith({
      campanhaId: paginaPersistida.campanhaId,
      paginaCadernoId: 9,
    });
  });

  it('página inexistente ou de ex-membro permanece indisponível', async () => {
    paginaRepositorio.recuperarPagina.mockResolvedValue(null);

    await expect(service.recuperarPagina({ id: 99 }, usuarioMestre)).rejects.toBeInstanceOf(
      ResourceNotFoundException,
    );
    expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
  });

  it('jogador busca por padrão somente no próprio caderno e nas próprias fichas', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });
    paginaRepositorio.buscarCampanha.mockResolvedValue(
      new PaginatedResult({ itens: [], totalItens: 0, paginaAtual: 1, totalPaginas: 0 }),
    );

    await service.buscarCampanha({ campanhaId: 3, termo: 'contenção' }, usuarioAutor);

    expect(paginaRepositorio.buscarCampanha).toHaveBeenCalledWith({
      campanhaId: 3,
      usuarioAtivoId: 7,
      termo: 'contenção',
      fontes: [
        BuscaCampanhaFonteEnum.MEU_CADERNO,
        BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
        BuscaCampanhaFonteEnum.MINHAS_FICHAS,
      ],
      pagina: 1,
      limite: 20,
    });
  });

  it('mestre busca por padrão no próprio caderno, cadernos dos jogadores e fichas da campanha', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.MESTRE,
    });
    paginaRepositorio.buscarCampanha.mockResolvedValue(
      new PaginatedResult({ itens: [], totalItens: 0, paginaAtual: 1, totalPaginas: 0 }),
    );

    await service.buscarCampanha({ campanhaId: 3, termo: 'contenção' }, usuarioMestre);

    expect(paginaRepositorio.buscarCampanha).toHaveBeenCalledWith(
      expect.objectContaining({
        fontes: [
          BuscaCampanhaFonteEnum.MEU_CADERNO,
          BuscaCampanhaFonteEnum.CADERNOS_JOGADORES,
          BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
          BuscaCampanhaFonteEnum.FICHAS_CAMPANHA,
        ],
      }),
    );
  });

  it('recusa fonte reservada ao mestre antes de consultar o repository', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    await expect(
      service.buscarCampanha(
        {
          campanhaId: 3,
          termo: 'x',
          fontes: [BuscaCampanhaFonteEnum.CADERNOS_JOGADORES],
        },
        usuarioAutor,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedAccessException);
    expect(paginaRepositorio.buscarCampanha).not.toHaveBeenCalled();
  });

  it('recusa código de fonte desconhecido como erro de negócio', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.MESTRE,
    });

    await expect(
      service.buscarCampanha(
        { campanhaId: 3, termo: 'x', fontes: ['DESCONHECIDA' as BuscaCampanhaFonteEnum] },
        usuarioMestre,
      ),
    ).rejects.toBeInstanceOf(BusinessException);
    expect(paginaRepositorio.buscarCampanha).not.toHaveBeenCalled();
  });

  it('termo vazio devolve página vazia sem executar busca', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });

    const resultado = await service.buscarCampanha({ campanhaId: 3, termo: '   ' }, usuarioAutor);

    expect(resultado).toEqual({
      itens: [],
      totalItens: 0,
      paginaAtual: 1,
      totalPaginas: 0,
    });
    expect(paginaRepositorio.buscarCampanha).not.toHaveBeenCalled();
  });

  describe('"Só eu vejo"', () => {
    const doEsquadrao = {
      ...paginaPersistida,
      usuarioAutorId: null,
      autorNome: null,
      tipo: 'ESQUADRAO' as never,
      estadoColaborativo: new Uint8Array([1]),
    };
    const comoPapel = (papel: TipoCampanhaMembroPapelEnum) =>
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel });

    it('um jogador privatiza a do esquadrão, vira o autor e ela sai da lista dos outros', async () => {
      comoPapel(TipoCampanhaMembroPapelEnum.JOGADOR);
      paginaRepositorio.recuperarPaginaEsquadrao.mockResolvedValue(doEsquadrao);
      paginaRepositorio.recuperarPagina.mockResolvedValue({
        ...paginaPersistida,
        usuarioAutorId: 22,
      });

      const { pagina } = await service.alterarPrivacidade({ id: 9, privado: true }, outroJogador);

      expect(paginaRepositorio.privarPagina).toHaveBeenCalledWith({ id: 9, usuarioAutorId: 22 });
      expect(pagina.usuarioAutorId).toBe(22);
      expect(campanhaGateway.emitirPaginaEsquadraoExcluida).toHaveBeenCalledWith({
        campanhaId: 3,
        paginaId: 9,
      });
      expect(quadro['privarPagina']).toHaveBeenCalledWith({ paginaId: 9, autorId: 22 });
      expect(calendario.anunciarMudancaDePagina).toHaveBeenCalledWith({ campanhaId: 3, paginaCadernoId: 9 });
    });

    it('o mestre não privatiza página do esquadrão', async () => {
      comoPapel(TipoCampanhaMembroPapelEnum.MESTRE);
      paginaRepositorio.recuperarPaginaEsquadrao.mockResolvedValue(doEsquadrao);

      await expect(
        service.alterarPrivacidade({ id: 9, privado: true }, usuarioMestre),
      ).rejects.toBeInstanceOf(UnauthorizedAccessException);
      expect(paginaRepositorio.privarPagina).not.toHaveBeenCalled();
    });

    it('a privada de outro: 404 para jogador, 403 para o mestre', async () => {
      paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
      comoPapel(TipoCampanhaMembroPapelEnum.JOGADOR);
      await expect(
        service.alterarPrivacidade({ id: 9, privado: false }, outroJogador),
      ).rejects.toBeInstanceOf(ResourceNotFoundException);
      comoPapel(TipoCampanhaMembroPapelEnum.MESTRE);
      await expect(
        service.alterarPrivacidade({ id: 9, privado: false }, usuarioMestre),
      ).rejects.toBeInstanceOf(UnauthorizedAccessException);
    });

    it('compartilhar uma página com texto exige o estado dele', async () => {
      comoPapel(TipoCampanhaMembroPapelEnum.JOGADOR);
      paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);

      await expect(
        service.alterarPrivacidade(
          { id: 9, privado: false, updatedDate: paginaPersistida.updatedDate },
          usuarioAutor,
        ),
      ).rejects.toBeInstanceOf(BusinessException);
      expect(paginaRepositorio.compartilharPagina).not.toHaveBeenCalled();
    });

    it('compartilha com o texto e o título no documento Yjs', async () => {
      comoPapel(TipoCampanhaMembroPapelEnum.JOGADOR);
      paginaRepositorio.recuperarPagina.mockResolvedValue(paginaPersistida);
      paginaRepositorio.recuperarPaginaEsquadrao
        .mockResolvedValueOnce(null)
        .mockResolvedValue(doEsquadrao);
      const documento = new Y.Doc();
      documento.getXmlFragment('prosemirror').insert(0, [new Y.XmlElement('paragraph')]);
      const estado = Buffer.from(Y.encodeStateAsUpdate(documento)).toString('base64');

      await service.alterarPrivacidade(
        { id: 9, privado: false, estado, updatedDate: paginaPersistida.updatedDate },
        usuarioAutor,
      );
      expect(paginaRepositorio.compartilharPagina).toHaveBeenCalledWith(
        expect.objectContaining({ updatedDate: paginaPersistida.updatedDate }),
      );

      const gravado = new Y.Doc();
      Y.applyUpdate(
        gravado,
        (
          paginaRepositorio.compartilharPagina.mock.calls[0][0] as {
            estadoColaborativo: Uint8Array;
          }
        ).estadoColaborativo,
      );
      expect(gravado.getText('titulo').toJSON()).toBe('Relatório');
      expect(gravado.getXmlFragment('prosemirror').length).toBe(1);
      expect(campanhaGateway.emitirPaginaEsquadraoCriada).toHaveBeenCalled();
      expect(calendario.anunciarMudancaDePagina).toHaveBeenCalled();
      expect(quadro['limparCitacoesAusentes']).toHaveBeenCalledWith({
        paginaId: 9,
        conteudoMarkdown: expect.any(String) as unknown,
      });
      expect(quadro['compartilharPagina']).toHaveBeenCalledWith({ paginaId: 9 });
    });

    it('pedir o que a página já é não grava nem emite', async () => {
      comoPapel(TipoCampanhaMembroPapelEnum.JOGADOR);
      paginaRepositorio.recuperarPaginaEsquadrao.mockResolvedValue(doEsquadrao);

      await service.alterarPrivacidade({ id: 9, privado: false }, outroJogador);

      expect(paginaRepositorio.privarPagina).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirPaginaEsquadraoExcluida).not.toHaveBeenCalled();
    });
  });

  it('página criada pelo Caderno ganha lugar no quadro', async () => {
    campanhaRepositorio.recuperarMembro.mockResolvedValue({
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
    });
    paginaRepositorio.criarPagina.mockResolvedValue(paginaPersistida);

    await service.criarPagina(
      { campanhaId: 3, titulo: 'Relatório', conteudoMarkdown: '' },
      usuarioAutor,
    );

    expect(quadro['prenderPaginaNova']).toHaveBeenCalledWith({ paginaId: 9, usuarioId: 7 });
  });

  // O pedido sem os campos é recusado antes de qualquer leitura ou gravação (P-164, P-169).
  it.each([
    ['criarPagina', () => service.criarPagina({ campanhaId: 1 } as never, { sub: 7 } as never)],
    ['criarPaginaEsquadrao', () => service.criarPaginaEsquadrao({ campanhaId: 1 } as never, { sub: 7 } as never)],
    ['alterarPagina', () => service.alterarPagina({ id: 1 } as never, { sub: 7 } as never)],
  ])('recusa %s sem os campos', async (_metodo, chamar) => {
    await expect(chamar()).rejects.toMatchObject({ response: { mensagem: 'Dados inválidos' } });
  });
});
