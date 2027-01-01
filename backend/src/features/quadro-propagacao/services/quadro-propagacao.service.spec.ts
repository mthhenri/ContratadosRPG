import type {
  QuadroFioInternoRecuperadoDto,
  QuadroLugarInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  TipoDocumentoEnum,
  QuadroAncoraTipoEnum, TipoQuadroEnum,
  TipoQuadroItemEnum,
} from '@contratados-rpg/shared/enums';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { QuadroPropagacaoService } from './quadro-propagacao.service';

function lugarDeDocumento(
  id: number,
  quadro: TipoQuadroEnum,
  revelado: boolean,
): QuadroLugarInternoRecuperadoDto {
  return {
    id,
    campanhaId: 5,
    quadro,
    tipoItem: TipoQuadroItemEnum.DOCUMENTO,
    itemId: 70,
    posicaoX: 40,
    posicaoY: 60,
    largura: 270,
    rotacao: 1,
    categoriaId: null,
    dosJogadores: false,
    createdDate: '2026-11-29T00:00:00.000000Z',
    nota: null,
    documento: {
      id: 70,
      titulo: 'Carta cifrada',
      tipo: TipoDocumentoEnum.TEXTO,
      trecho: 'segredo',
      imagemUrl: null,
      revelado,
    },
    pagina: null,
    privadoAutorId: null,
    presoPorNome: 'Ana',
    presoPeloMestre: false,
    quando: null,
    linhaZonaId: null,
  };
}

const FIO: QuadroFioInternoRecuperadoDto = {
  id: 10,
  campanhaId: 5,
  quadro: TipoQuadroEnum.JOGADOR,
  lugarOrigemId: 1,
  lugarDestinoId: 2,
  rotulo: 'contradiz',
  duvida: false,
  ancoraOrigem: null,
  origemPrivadoAutorId: null,
  destinoPrivadoAutorId: 2,
  origemOculta: false,
  destinoOculta: false,
};

describe('QuadroPropagacaoService — ganchos da Biblioteca', () => {
  let repositorio: Record<string, Mock>;
  let gateway: { emitirQuadro: Mock };
  let service: QuadroPropagacaoService;

  beforeEach(() => {
    repositorio = {
      listarLugaresDoItem: vi.fn(),
      listarFiosDoLugar: vi.fn().mockResolvedValue([FIO]),
      recuperarLugar: vi.fn().mockResolvedValue(lugarDeDocumento(2, TipoQuadroEnum.JOGADOR, true)),
      excluirLugaresDoItem: vi.fn(),
      removerLugar: vi.fn(),
    };
    gateway = { emitirQuadro: vi.fn() };
    service = new QuadroPropagacaoService(
      repositorio as never,
      { execute: (operacao: () => Promise<unknown>) => operacao() } as never,
      gateway as never,
    );
  });

  it('ocultar tira os lugares do quadro dos jogadores sem título e sem apagar nada', async () => {
    repositorio.listarLugaresDoItem.mockResolvedValue([
      lugarDeDocumento(1, TipoQuadroEnum.JOGADOR, false),
      lugarDeDocumento(4, TipoQuadroEnum.MESTRE, false),
    ]);

    await service.ocultarDocumento({ documentoId: 70 });

    expect(repositorio.removerLugar).not.toHaveBeenCalled();
    expect(JSON.stringify(gateway.emitirQuadro.mock.calls)).not.toMatch(/Carta|segredo|contradiz/);
    expect(gateway.emitirQuadro.mock.calls).toEqual([
      [
        'quadro:removido',
        expect.objectContaining({ quadro: TipoQuadroEnum.JOGADOR, lugarIds: [1], fioIds: [] }),
        { alvo: 'JOGADORES' },
      ],
      // O fio de ponta privada só é contado a quem o via.
      [
        'quadro:removido',
        expect.objectContaining({ lugarIds: [], fioIds: [10] }),
        { alvo: 'PRIVADO', usuarioAutorId: 2 },
      ],
    ]);
  });

  it('revelar devolve o lugar na mesma posição, com o fio', async () => {
    repositorio.listarLugaresDoItem.mockResolvedValue([
      lugarDeDocumento(1, TipoQuadroEnum.JOGADOR, true),
    ]);

    await service.revelarDocumento({ documentoId: 70 });

    const [primeiroEvento] = gateway.emitirQuadro.mock.calls;
    expect(primeiroEvento).toMatchObject([
      'quadro:lugar-alterado',
      { lugar: { posicaoX: 40, posicaoY: 60 } },
      { alvo: 'JOGADORES' },
    ]);
    expect(gateway.emitirQuadro).toHaveBeenCalledWith('quadro:fio-alterado', expect.anything(), {
      alvo: 'PRIVADO',
      usuarioAutorId: 2,
    });
  });

  it('excluir um documento já oculto não conta à mesa que ele estava no quadro', async () => {
    repositorio.listarLugaresDoItem.mockResolvedValue([
      lugarDeDocumento(1, TipoQuadroEnum.JOGADOR, false),
    ]);
    repositorio.listarFiosDoLugar.mockResolvedValue([{ ...FIO, origemOculta: true }]);

    const remover = await service.prepararRemocaoItem({
      tipoItem: TipoQuadroItemEnum.DOCUMENTO,
      itemId: 70,
    });
    await remover();

    expect(repositorio.excluirLugaresDoItem).toHaveBeenCalled();
    expect(gateway.emitirQuadro).not.toHaveBeenCalled();
  });

  it('excluir o item apaga lugares e fios nos dois quadros, só depois de chamado o retorno', async () => {
    repositorio.listarLugaresDoItem.mockResolvedValue([
      lugarDeDocumento(1, TipoQuadroEnum.JOGADOR, true),
      lugarDeDocumento(4, TipoQuadroEnum.MESTRE, true),
    ]);

    const remover = await service.prepararRemocaoItem({
      tipoItem: TipoQuadroItemEnum.DOCUMENTO,
      itemId: 70,
    });
    expect(repositorio.excluirLugaresDoItem).not.toHaveBeenCalled();
    expect(gateway.emitirQuadro).not.toHaveBeenCalled();

    await remover();

    expect(repositorio.excluirLugaresDoItem).toHaveBeenCalledWith({
      tipoItem: TipoQuadroItemEnum.DOCUMENTO,
      itemId: 70,
    });
    expect(gateway.emitirQuadro).toHaveBeenCalledWith(
      'quadro:removido',
      expect.objectContaining({ quadro: TipoQuadroEnum.MESTRE, lugarIds: [4] }),
      { alvo: 'MESTRE' },
    );
  });
});

describe('QuadroPropagacaoService — páginas', () => {
  const pagina = (parcial: object = {}) => ({
    id: 200,
    campanhaId: 5,
    quadroOrigem: TipoQuadroEnum.JOGADOR,
    tipo: 'PRIVADA',
    titulo: 'Suspeitas',
    conteudoMarkdown: 'segredo',
    usuarioAutorId: 2,
    autorNome: 'Ana',
    privado: true,
    createdDate: '2026-11-29T00:00:00.000000Z',
    updatedDate: '2026-11-29T00:00:00.000000Z',
    ...parcial,
  });
  const lugarDePagina = (): QuadroLugarInternoRecuperadoDto => ({
    ...lugarDeDocumento(2, TipoQuadroEnum.JOGADOR, true),
    tipoItem: TipoQuadroItemEnum.PAGINA,
    itemId: 200,
    documento: null,
    privadoAutorId: 2,
  });
  let repositorio: Record<string, Mock>;
  let gateway: { emitirQuadro: Mock };
  let service: QuadroPropagacaoService;

  beforeEach(() => {
    repositorio = {
      recuperarPagina: vi.fn().mockResolvedValue(pagina()),
      listarLugaresDoItem: vi.fn().mockResolvedValue([lugarDePagina()]),
      listarFiosDoLugar: vi.fn().mockResolvedValue([]),
      listarLugares: vi.fn().mockResolvedValue([]),
      listarZonas: vi.fn().mockResolvedValue([]),
      travarQuadro: vi.fn(),
      criarZona: vi.fn().mockResolvedValue(30),
      criarLugar: vi.fn().mockResolvedValue(2),
      recuperarZona: vi.fn().mockResolvedValue({
        id: 30,
        campanhaId: 5,
        quadro: TipoQuadroEnum.JOGADOR,
        nome: 'Do Caderno',
        posicaoX: 0,
        posicaoY: 0,
      }),
      recuperarLugar: vi.fn().mockResolvedValue(lugarDePagina()),
      alterarAncoraDoFio: vi.fn(),
    };
    gateway = { emitirQuadro: vi.fn() };
    service = new QuadroPropagacaoService(
      repositorio as never,
      { execute: (operacao: () => Promise<unknown>) => operacao() } as never,
      gateway as never,
    );
  });

  const audiencias = () =>
    gateway.emitirQuadro.mock.calls.map((chamada: unknown[]) => [chamada[0], chamada[2]]);

  it('antes de compartilhar, apaga só a citação que saiu da página e só nos fios que saem dela', async () => {
    const ancora = (citacao: string) => ({
      tipo: QuadroAncoraTipoEnum.TRECHO as const,
      citacao,
      indiceBloco: 1,
    });
    repositorio.listarFiosDoLugar.mockResolvedValue([
      { ...FIO, id: 11, lugarOrigemId: 2, ancoraOrigem: ancora('frase apagada') },
      { ...FIO, id: 12, lugarOrigemId: 2, ancoraOrigem: ancora('ainda aqui') },
      { ...FIO, id: 13, lugarOrigemId: 9, lugarDestinoId: 2, ancoraOrigem: ancora('de outra') },
      { ...FIO, id: 14, lugarOrigemId: 2 },
    ]);

    await service.limparCitacoesAusentes({ paginaId: 200, conteudoMarkdown: 'texto **ainda** aqui' });

    expect(repositorio.alterarAncoraDoFio.mock.calls).toEqual([
      [{ id: 11, ancoraOrigem: ancora('') }],
    ]);
  });

  it('privatizar tira dos demais só com ids e devolve ao autor e ao mestre', async () => {
    await service.privarPagina({ paginaId: 200, autorId: 2 });

    expect(audiencias()).toEqual([
      ['quadro:removido', { alvo: 'JOGADORES_EXCETO_AUTOR', usuarioAutorId: 2 }],
      ['quadro:lugar-alterado', { alvo: 'PRIVADO', usuarioAutorId: 2 }],
    ]);
    expect(gateway.emitirQuadro.mock.calls[0][1]).toMatchObject({
      lugarIds: [2],
      paginaIds: [200],
    });
    expect(JSON.stringify(gateway.emitirQuadro.mock.calls[0])).not.toMatch(/Suspeitas|segredo/);
  });

  it('página privada solta só é anunciada ao autor e ao mestre', async () => {
    repositorio.listarLugaresDoItem.mockResolvedValue([]);

    await service.anunciarPagina({ paginaId: 200 });

    expect(audiencias()).toEqual([
      ['quadro:item-alterado', { alvo: 'PRIVADO', usuarioAutorId: 2 }],
    ]);
  });

  it('a página privada nova não cria a zona à vista de todos', async () => {
    await service.prenderPaginaNova({ paginaId: 200, usuarioId: 2 });

    expect(repositorio.criarZona).not.toHaveBeenCalled();
    expect(repositorio.travarQuadro).toHaveBeenCalled();
    expect(audiencias()).toEqual([
      ['quadro:lugar-alterado', { alvo: 'PRIVADO', usuarioAutorId: 2 }],
    ]);
  });

  it('a página compartilhada nova cria a zona "Do Caderno" e prende nela', async () => {
    repositorio.recuperarPagina.mockResolvedValue(
      pagina({ tipo: 'ESQUADRAO', privado: false, usuarioAutorId: null }),
    );

    await service.prenderPaginaNova({ paginaId: 200, usuarioId: 2 });

    expect(repositorio.criarZona).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Do Caderno' }),
    );
    expect(repositorio.criarLugar).toHaveBeenCalledWith(
      expect.objectContaining({ posicaoX: 0, posicaoY: 90, rotacao: 0 }),
    );
    expect(audiencias()[0]).toEqual(['quadro:zona-alterada', { alvo: 'JOGADORES' }]);
  });
});
