import type {
  QuadroFioInternoRecuperadoDto,
  QuadroLugarInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  TipoDocumentoEnum,
  TipoQuadroEnum,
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
      { executar: (operacao: () => Promise<unknown>) => operacao() } as never,
      gateway as never,
    );
  });

  it('ocultar tira os lugares do quadro dos jogadores sem título e sem apagar nada', async () => {
    repositorio.listarLugaresDoItem.mockResolvedValue([
      lugarDeDocumento(1, TipoQuadroEnum.JOGADOR, false),
      lugarDeDocumento(4, TipoQuadroEnum.MESTRE, false),
    ]);

    await service.ocultarDocumento(70);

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

    await service.revelarDocumento(70);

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
