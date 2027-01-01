import type {
  QuadroFioInternoRecuperadoDto,
  QuadroLugarInternoRecuperadoDto,
  QuadroNotaInternoRecuperadaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAcaoEnum,
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
  TipoUsuarioEnum,
} from '@contratados-rpg/shared/enums';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../../core/exceptions';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { QuadroPropagacaoService } from '../../quadro-propagacao/services/quadro-propagacao.service';
import { QuadroService } from './quadro.service';

const MESTRE = 1;
const AUTOR = 2;
const OUTRO = 3;
const ESPECTADOR = 4;
const FORASTEIRO = 5;
const CAMPANHA = 5;

const PAPEL: Readonly<Record<number, TipoCampanhaMembroPapelEnum>> = {
  [MESTRE]: TipoCampanhaMembroPapelEnum.MESTRE,
  [AUTOR]: TipoCampanhaMembroPapelEnum.JOGADOR,
  [OUTRO]: TipoCampanhaMembroPapelEnum.JOGADOR,
  [ESPECTADOR]: TipoCampanhaMembroPapelEnum.ESPECTADOR,
};

function usuario(sub: number): JwtPayload {
  return { sub, login: `u${sub}`, tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };
}

function nota(
  parcial: Partial<QuadroNotaInternoRecuperadaDto> = {},
): QuadroNotaInternoRecuperadaDto {
  return {
    id: 100,
    campanhaId: CAMPANHA,
    quadroOrigem: TipoQuadroEnum.JOGADOR,
    titulo: 'Porão',
    conteudoMarkdown: 'Trancado.',
    usuarioAutorId: AUTOR,
    autorNome: 'Autor',
    privado: false,
    createdDate: '2026-11-29T00:00:00.000000Z',
    updatedDate: '2026-11-29T00:00:00.000000Z',
    ...parcial,
  };
}

function lugar(
  id: number,
  parcial: Partial<QuadroLugarInternoRecuperadoDto> = {},
): QuadroLugarInternoRecuperadoDto {
  return {
    id,
    campanhaId: CAMPANHA,
    quadro: TipoQuadroEnum.JOGADOR,
    tipoItem: TipoQuadroItemEnum.NOTA,
    itemId: 100 + id,
    posicaoX: 0,
    posicaoY: 0,
    largura: 250,
    rotacao: 0,
    categoriaId: null,
    dosJogadores: true,
    createdDate: '2026-11-29T00:00:00.000000Z',
    nota: null,
    documento: null,
    pagina: null,
    privadoAutorId: null,
    presoPorNome: 'Autor',
    presoPeloMestre: false,
    quando: null,
    linhaZonaId: null,
    ...parcial,
  };
}

function fio(
  id: number,
  parcial: Partial<QuadroFioInternoRecuperadoDto> = {},
): QuadroFioInternoRecuperadoDto {
  return {
    id,
    campanhaId: CAMPANHA,
    quadro: TipoQuadroEnum.JOGADOR,
    lugarOrigemId: 1,
    lugarDestinoId: 2,
    rotulo: null,
    duvida: false,
    ancoraOrigem: null,
    origemPrivadoAutorId: null,
    destinoPrivadoAutorId: null,
    origemOculta: false,
    destinoOculta: false,
    ...parcial,
  };
}

const COMPARTILHADO = lugar(1);
const PRIVADO = lugar(2, { privadoAutorId: AUTOR });
const DOCUMENTO_OCULTO = lugar(3, {
  tipoItem: TipoQuadroItemEnum.DOCUMENTO,
  documento: {
    id: 70,
    titulo: 'Carta cifrada',
    tipo: TipoDocumentoEnum.TEXTO,
    trecho: 'segredo',
    imagemUrl: null,
    revelado: false,
  },
});
const DO_MESTRE = lugar(4, { quadro: TipoQuadroEnum.MESTRE, dosJogadores: false });
const LUGARES = [COMPARTILHADO, PRIVADO, DOCUMENTO_OCULTO, DO_MESTRE];

describe('QuadroService', () => {
  let repositorio: Record<string, Mock>;
  let gateway: { emitirQuadro: Mock };
  let documentoService: { recuperarDocumento: Mock; revelarDocumento: Mock };
  let paginaCadernoService: { recuperarPaginaDoQuadro: Mock; criarPaginaSemLugar: Mock };
  let service: QuadroService;

  beforeEach(() => {
    repositorio = {
      listarLugares: vi.fn(({ quadro }: { quadro: TipoQuadroEnum }) =>
        Promise.resolve(LUGARES.filter((item) => item.quadro === quadro)),
      ),
      recuperarLugar: vi.fn(({ id }: { id: number }) =>
        Promise.resolve(LUGARES.find((item) => item.id === id) ?? null),
      ),
      recuperarLugarPorItem: vi.fn().mockResolvedValue(null),
      listarLugaresDoItem: vi.fn().mockResolvedValue([]),
      criarLugar: vi.fn().mockResolvedValue(1),
      alterarPosicaoLugar: vi.fn(),
      alterarCategoriaLugar: vi.fn(),
      alterarQuandoLugar: vi.fn(),
      removerLugar: vi.fn(),
      recuperarNota: vi.fn().mockResolvedValue(nota()),
      listarNotasSoltas: vi
        .fn()
        .mockResolvedValue([nota({ id: 101 }), nota({ id: 102, privado: true })]),
      criarNota: vi.fn().mockResolvedValue(100),
      alterarNota: vi.fn().mockResolvedValue(true),
      excluirNota: vi.fn(),
      listarFios: vi
        .fn()
        .mockResolvedValue([fio(10, { destinoPrivadoAutorId: AUTOR })]),
      listarFiosDoLugar: vi.fn().mockResolvedValue([]),
      recuperarFio: vi.fn().mockResolvedValue(fio(10)),
      criarFio: vi.fn().mockResolvedValue(10),
      alterarFio: vi.fn(),
      alterarAncoraDoFio: vi.fn(),
      excluirFio: vi.fn(),
      excluirFiosDoLugar: vi.fn(),
      listarZonas: vi.fn().mockResolvedValue([]),
      recuperarZona: vi.fn(),
      criarZona: vi.fn().mockResolvedValue(30),
      listarCategorias: vi.fn().mockResolvedValue([]),
      recuperarCategoria: vi.fn(),
      criarCategoria: vi.fn(),
      excluirCategoria: vi.fn(),
      listarPaginasSoltas: vi.fn().mockResolvedValue([]),
      recuperarPagina: vi.fn().mockResolvedValue(null),
      contar: vi.fn().mockResolvedValue(0),
      travarQuadro: vi.fn(),
    };
    gateway = { emitirQuadro: vi.fn() };
    documentoService = { recuperarDocumento: vi.fn(), revelarDocumento: vi.fn() };
    paginaCadernoService = {
      recuperarPaginaDoQuadro: vi.fn(),
      criarPaginaSemLugar: vi.fn().mockResolvedValue({ id: 200 }),
    };
    const transacao = { execute: vi.fn((operacao: () => Promise<unknown>) => operacao()) };
    const campanhaRepositorio = {
      recuperarMembro: vi.fn(({ usuarioId }: { usuarioId: number }) =>
        Promise.resolve(PAPEL[usuarioId] ? { papel: PAPEL[usuarioId] } : null),
      ),
    };
    const propagacao = new QuadroPropagacaoService(
      repositorio as never,
      transacao as never,
      gateway as never,
    );
    service = new QuadroService(
      repositorio as never,
      propagacao,
      campanhaRepositorio as never,
      transacao as never,
      documentoService as never,
      paginaCadernoService as never,
    );
  });

  const idsDosLugares = async (sub: number) =>
    (await service.recuperarQuadro({ campanhaId: CAMPANHA }, usuario(sub))).lugares.map(
      (item) => item.id,
    );

  describe('leitura', () => {
    it('cada cargo recebe o próprio quadro, e quem não é membro recebe 403', async () => {
      expect(await idsDosLugares(MESTRE)).toEqual([4]);
      expect(await idsDosLugares(AUTOR)).toEqual([1, 2]);
      await expect(idsDosLugares(FORASTEIRO)).rejects.toThrow(UnauthorizedAccessException);
    });

    it('item "Só eu vejo" e o fio que o toca não chegam a outro jogador nem ao espectador', async () => {
      for (const sub of [OUTRO, ESPECTADOR]) {
        const quadro = await service.recuperarQuadro({ campanhaId: CAMPANHA }, usuario(sub));
        expect(quadro.lugares.map((item) => item.id)).toEqual([1]);
        expect(quadro.fios).toEqual([]);
        expect(quadro.notasSoltas.map((item) => item.id)).toEqual([101]);
        expect(quadro.itensNoQuadroMestre).toEqual([]);
      }
    });

    it('o autor e o mestre veem o privado; documento oculto some para os dois', async () => {
      const doAutor = await service.recuperarQuadro({ campanhaId: CAMPANHA }, usuario(AUTOR));
      const doMestre = await service.recuperarQuadroJogadores(
        { campanhaId: CAMPANHA },
        usuario(MESTRE),
      );
      for (const quadro of [doAutor, doMestre]) {
        expect(quadro.lugares.map((item) => item.id)).toEqual([1, 2]);
        expect(quadro.fios.map((item) => item.id)).toEqual([10]);
        expect(quadro.notasSoltas.map((item) => item.id)).toEqual([101, 102]);
      }
      expect(doAutor.editavel).toBe(true);
      expect(doMestre.editavel).toBe(false);
      expect(doMestre.itensNoQuadroMestre).toEqual([
        { tipoItem: TipoQuadroItemEnum.NOTA, itemId: 104 },
      ]);
    });
  });

  describe('prévia do mestre do quadro dos jogadores', () => {
    const previa = (sub: number, alvo: number) =>
      service.recuperarQuadroJogadoresPrevia(
        { campanhaId: CAMPANHA, usuarioAlvoId: alvo },
        usuario(sub),
      );

    it('o mestre recebe o recorte do alvo: o privado dele, em só leitura e sem o quadro do mestre', async () => {
      const doAutor = await previa(MESTRE, AUTOR);
      expect(doAutor.lugares.map((item) => item.id)).toEqual([1, 2]);
      expect(doAutor.fios.map((item) => item.id)).toEqual([10]);
      expect(doAutor.notasSoltas.map((item) => item.id)).toEqual([101, 102]);
      expect(doAutor.editavel).toBe(false);
      expect(doAutor.itensNoQuadroMestre).toEqual([]);
      expect(repositorio.listarLugares).not.toHaveBeenCalledWith(
        expect.objectContaining({ quadro: TipoQuadroEnum.MESTRE }),
      );
    });

    it('o privado de outro jogador, o documento oculto e o do mestre não aparecem', async () => {
      const doOutro = await previa(MESTRE, OUTRO);
      expect(doOutro.lugares.map((item) => item.id)).toEqual([1]);
      expect(doOutro.fios).toEqual([]);
      expect(doOutro.notasSoltas.map((item) => item.id)).toEqual([101]);
      expect(doOutro.editavel).toBe(false);
      expect(doOutro.itensNoQuadroMestre).toEqual([]);
    });

    it('jogador, espectador e quem não é membro são negados', async () => {
      for (const sub of [AUTOR, ESPECTADOR, FORASTEIRO]) {
        await expect(previa(sub, OUTRO)).rejects.toThrow(UnauthorizedAccessException);
      }
    });

    it('alvo que não é jogador da campanha é 404', async () => {
      for (const alvo of [MESTRE, ESPECTADOR, FORASTEIRO]) {
        await expect(previa(MESTRE, alvo)).rejects.toThrow(ResourceNotFoundException);
      }
    });
  });

  describe('o que não se vê é 404; o que se vê e não se altera é 403', () => {
    const mover = (id: number, sub: number) =>
      service.alterarPosicaoLugar({ id, posicaoX: 10, posicaoY: 20 }, usuario(sub));

    it('jogador e espectador recebem 404 no quadro do mestre', async () => {
      for (const sub of [AUTOR, ESPECTADOR]) {
        await expect(mover(4, sub)).rejects.toThrow(ResourceNotFoundException);
        await expect(service.removerLugar({ id: 4 }, usuario(sub))).rejects.toThrow(
          ResourceNotFoundException,
        );
      }
      repositorio.recuperarZona.mockResolvedValue({
        id: 1,
        campanhaId: CAMPANHA,
        quadro: TipoQuadroEnum.MESTRE,
      });
      await expect(service.excluirZona({ id: 1 }, usuario(AUTOR))).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('item privado de outro jogador é 404', async () => {
      await expect(mover(2, OUTRO)).rejects.toThrow(ResourceNotFoundException);
      repositorio.recuperarNota.mockResolvedValue(nota({ privado: true }));
      await expect(
        service.excluirNota({ id: 100 }, usuario(OUTRO)),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('mestre e espectador recebem 403 ao escrever no quadro dos jogadores', async () => {
      // Fio de pontas visíveis a todos: o que se testa é a escrita, não a visão.
      repositorio.recuperarFio.mockResolvedValue(fio(10, { lugarDestinoId: 1 }));
      for (const sub of [MESTRE, ESPECTADOR]) {
        await expect(mover(1, sub)).rejects.toThrow(UnauthorizedAccessException);
        await expect(service.excluirFio({ id: 10 }, usuario(sub))).rejects.toThrow(
          UnauthorizedAccessException,
        );
        await expect(service.excluirNota({ id: 100 }, usuario(sub))).rejects.toThrow(
          UnauthorizedAccessException,
        );
      }
      await expect(
        service.criarCategoria(
          { campanhaId: CAMPANHA, nome: 'Pista', cor: TipoQuadroCategoriaCorEnum.AMARELO },
          usuario(ESPECTADOR),
        ),
      ).rejects.toThrow(UnauthorizedAccessException);
      expect(repositorio.alterarPosicaoLugar).not.toHaveBeenCalled();
    });

    it('qualquer jogador move o item compartilhado', async () => {
      await mover(1, OUTRO);
      expect(repositorio.alterarPosicaoLugar).toHaveBeenCalledWith({
        id: 1,
        posicaoX: 10,
        posicaoY: 20,
      });
    });
  });

  describe('notas', () => {
    const alterar = (sub: number, privado: boolean) =>
      service.alterarNota(
        { id: 100, titulo: 'Porão', conteudoMarkdown: 'Aberto.', privado },
        usuario(sub),
      );

    it('outro jogador altera a nota compartilhada, mas não a torna privada', async () => {
      await alterar(OUTRO, false);
      expect(repositorio.alterarNota).toHaveBeenCalled();
      await expect(alterar(OUTRO, true)).rejects.toThrow(UnauthorizedAccessException);
    });

    it('o mestre não altera a nota dos jogadores, mesmo levada ao quadro dele', async () => {
      await expect(alterar(MESTRE, false)).rejects.toThrow(UnauthorizedAccessException);
    });

    it('a nota do mestre não pode ser privada e nasce no quadro dele', async () => {
      const dto = {
        campanhaId: CAMPANHA,
        titulo: 'Bastidor',
        conteudoMarkdown: '',
        privado: true,
        posicaoX: 0,
        posicaoY: 0,
      };
      await expect(service.criarNota(dto, usuario(MESTRE))).rejects.toThrow(BusinessException);
      await service.criarNota({ ...dto, privado: false }, usuario(MESTRE));
      expect(repositorio.criarNota).toHaveBeenCalledWith(
        expect.objectContaining({ quadroOrigem: TipoQuadroEnum.MESTRE }),
      );
    });

    it('virar privada avisa quem deixou de ver só com ids, sem título', async () => {
      repositorio.recuperarNota
        .mockResolvedValueOnce(nota())
        .mockResolvedValue(nota({ privado: true }));
      repositorio.listarLugaresDoItem.mockResolvedValue([lugar(1, { privadoAutorId: AUTOR })]);

      await alterar(AUTOR, true);

      const remocao = gateway.emitirQuadro.mock.calls.find(
        ([nome]) => nome === 'quadro:removido',
      ) as [string, Record<string, unknown>, unknown];
      expect(remocao[2]).toEqual({ alvo: 'JOGADORES_EXCETO_AUTOR', usuarioAutorId: AUTOR });
      expect(remocao[1]).toMatchObject({ lugarIds: [1], notaIds: [100] });
      expect(JSON.stringify(remocao[1])).not.toContain('Porão');
      const conteudo = gateway.emitirQuadro.mock.calls.find(
        ([nome]) => nome === 'quadro:item-alterado',
      ) as [string, unknown, unknown];
      expect(conteudo[2]).toEqual({ alvo: 'PRIVADO', usuarioAutorId: AUTOR });
    });
  });

  describe('corridas e ids (revisão independente)', () => {
    const alterar = (sub: number, privado: boolean) =>
      service.alterarNota(
        { id: 100, titulo: 'Porão', conteudoMarkdown: 'Aberto.', privado },
        usuario(sub),
      );

    it('gravação que não pega porque a nota virou privada responde 404 e não emite', async () => {
      repositorio.alterarNota.mockResolvedValue(false);
      await expect(alterar(OUTRO, false)).rejects.toThrow(ResourceNotFoundException);
      expect(gateway.emitirQuadro).not.toHaveBeenCalled();
    });

    it('a gravação leva quem edita, para o banco decidir se `privado` muda', async () => {
      await alterar(OUTRO, false);
      expect(repositorio.alterarNota).toHaveBeenCalledWith(
        expect.objectContaining({ usuarioEditorId: OUTRO }),
      );
    });

    it('não devolve o conteúdo de um item que virou privado no meio da operação', async () => {
      repositorio.recuperarLugar.mockResolvedValueOnce(COMPARTILHADO).mockResolvedValue(PRIVADO);
      await expect(
        service.alterarPosicaoLugar({ id: 1, posicaoX: 1, posicaoY: 1 }, usuario(OUTRO)),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('virar privada não conta aos outros o fio que já era de um terceiro', async () => {
      repositorio.recuperarNota
        .mockResolvedValueOnce(nota())
        .mockResolvedValue(nota({ privado: true }));
      repositorio.listarLugaresDoItem.mockResolvedValue([lugar(1, { privadoAutorId: AUTOR })]);
      repositorio.listarFiosDoLugar.mockResolvedValue([
        fio(10, { origemPrivadoAutorId: AUTOR }),
        fio(11, { origemPrivadoAutorId: AUTOR, destinoPrivadoAutorId: OUTRO }),
        fio(12, { origemPrivadoAutorId: AUTOR, destinoOculta: true }),
      ]);

      await alterar(AUTOR, true);

      const remocoes = gateway.emitirQuadro.mock.calls
        .filter(([nome]) => nome === 'quadro:removido')
        .map(([, evento, audiencia]): unknown[] => [
          (evento as { fioIds: number[] }).fioIds,
          audiencia as unknown,
        ]);
      expect(remocoes).toEqual([
        [[10], { alvo: 'JOGADORES_EXCETO_AUTOR', usuarioAutorId: AUTOR }],
        [[11], { alvo: 'USUARIO', usuarioId: OUTRO }],
      ]);
    });
  });

  describe('prender, levar e tirar', () => {
    const prender = (tipoItem: TipoQuadroItemEnum, sub: number) =>
      service.criarLugar(
        { campanhaId: CAMPANHA, tipoItem, itemId: 70, posicaoX: 0, posicaoY: 0 },
        usuario(sub),
      );

    it('no quadro dos jogadores só entra documento revelado', async () => {
      documentoService.recuperarDocumento.mockResolvedValue({
        id: 70,
        campanhaId: CAMPANHA,
        tipo: TipoDocumentoEnum.IMAGEM,
        revelado: false,
      });
      await expect(prender(TipoQuadroItemEnum.DOCUMENTO, AUTOR)).rejects.toThrow(
        ResourceNotFoundException,
      );
      await prender(TipoQuadroItemEnum.DOCUMENTO, MESTRE);
      expect(repositorio.criarLugar).toHaveBeenCalledWith(
        expect.objectContaining({
          quadro: TipoQuadroEnum.MESTRE,
          largura: 250,
          usuarioAutorId: MESTRE,
        }),
      );
    });

    it('jogador não prende a página privada de outro', async () => {
      paginaCadernoService.recuperarPaginaDoQuadro.mockResolvedValue({
        id: 70,
        campanhaId: CAMPANHA,
        tipo: TipoPaginaCadernoEnum.PRIVADA,
        usuarioAutorId: OUTRO,
      });
      await expect(prender(TipoQuadroItemEnum.PAGINA, AUTOR)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('item já preso devolve o lugar existente, sem gravar', async () => {
      documentoService.recuperarDocumento.mockResolvedValue({
        id: 70,
        campanhaId: CAMPANHA,
        tipo: TipoDocumentoEnum.TEXTO,
        revelado: true,
      });
      repositorio.recuperarLugarPorItem.mockResolvedValue(COMPARTILHADO);
      expect((await prender(TipoQuadroItemEnum.DOCUMENTO, AUTOR)).lugar.id).toBe(1);
      expect(repositorio.criarLugar).not.toHaveBeenCalled();
    });

    it('só o mestre leva um item dos jogadores, e é o mesmo item', async () => {
      const levar = (sub: number) =>
        service.criarLugarMestre({ id: 1, posicaoX: 5, posicaoY: 5 }, usuario(sub));
      await expect(levar(AUTOR)).rejects.toThrow(UnauthorizedAccessException);
      await levar(MESTRE);
      expect(repositorio.criarLugar).toHaveBeenCalledWith(
        expect.objectContaining({
          quadro: TipoQuadroEnum.MESTRE,
          itemId: 101,
          usuarioAutorId: MESTRE,
        }),
      );
    });

    it('o lugar novo guarda quem prendeu e o devolve na resposta e no evento', async () => {
      documentoService.recuperarDocumento.mockResolvedValue({
        id: 70,
        campanhaId: CAMPANHA,
        tipo: TipoDocumentoEnum.TEXTO,
        revelado: true,
      });

      const resposta = await prender(TipoQuadroItemEnum.DOCUMENTO, OUTRO);

      expect(repositorio.criarLugar).toHaveBeenCalledWith(
        expect.objectContaining({ usuarioAutorId: OUTRO }),
      );
      expect(resposta.lugar.presoPorNome).toBe('Autor');
      expect(gateway.emitirQuadro).toHaveBeenCalledWith(
        'quadro:lugar-alterado',
        expect.objectContaining({
          lugar: expect.objectContaining({ presoPorNome: 'Autor' }) as unknown,
        }),
        expect.anything(),
      );
    });

    it('a nota nova nasce com quem a criou como quem prendeu', async () => {
      await service.criarNota(
        {
          campanhaId: CAMPANHA,
          titulo: 'Porão',
          conteudoMarkdown: '',
          privado: false,
          posicaoX: 0,
          posicaoY: 0,
        },
        usuario(AUTOR),
      );
      expect(repositorio.criarLugar).toHaveBeenCalledWith(
        expect.objectContaining({ usuarioAutorId: AUTOR }),
      );
    });

    it('tirar do quadro apaga o lugar e os fios, nunca a nota', async () => {
      await service.removerLugar({ id: 1 }, usuario(OUTRO));
      expect(repositorio.excluirFiosDoLugar).toHaveBeenCalledWith({ lugarId: 1 });
      expect(repositorio.removerLugar).toHaveBeenCalledWith({ id: 1 });
      expect(repositorio.excluirNota).not.toHaveBeenCalled();
    });

    it('o limite de lugares por quadro é recusado', async () => {
      repositorio.contar.mockResolvedValue(500);
      documentoService.recuperarDocumento.mockResolvedValue({
        id: 70,
        campanhaId: CAMPANHA,
        tipo: TipoDocumentoEnum.TEXTO,
        revelado: true,
      });
      await expect(prender(TipoQuadroItemEnum.DOCUMENTO, AUTOR)).rejects.toThrow(BusinessException);
    });
  });

  describe('revelar no quadro (quadro-08)', () => {
    const revelar = (sub: number) =>
      service.revelarDocumentoNoQuadro({ documentoId: 70 }, usuario(sub));
    const documento = (revelado: boolean) => ({
      id: 70,
      campanhaId: CAMPANHA,
      tipo: TipoDocumentoEnum.TEXTO,
      revelado,
    });

    beforeEach(() => {
      documentoService.recuperarDocumento.mockResolvedValue(documento(false));
      repositorio.recuperarZona.mockResolvedValue({
        id: 30,
        campanhaId: CAMPANHA,
        quadro: TipoQuadroEnum.JOGADOR,
        tipo: TipoQuadroZonaEnum.REGIAO,
        nome: 'Do mestre',
        posicaoX: 0,
        posicaoY: 480,
        largura: null,
      });
    });

    it('revela e prende no quadro dos jogadores, como quem prendeu o mestre', async () => {
      await revelar(MESTRE);
      expect(documentoService.revelarDocumento).toHaveBeenCalledWith({ id: 70 }, usuario(MESTRE));
      expect(repositorio.criarLugar).toHaveBeenCalledWith(
        expect.objectContaining({
          quadro: TipoQuadroEnum.JOGADOR,
          itemId: 70,
          usuarioAutorId: MESTRE,
        }),
      );
      expect(gateway.emitirQuadro).toHaveBeenCalledWith(
        'quadro:lugar-alterado',
        expect.objectContaining({ acao: { usuarioId: MESTRE, tipo: QuadroAcaoEnum.PRENDEU } }),
        { alvo: 'JOGADORES' },
      );
    });

    it('jogador e espectador recebem 403, sem revelar nem gravar', async () => {
      for (const sub of [AUTOR, ESPECTADOR]) {
        await expect(revelar(sub)).rejects.toThrow(UnauthorizedAccessException);
      }
      expect(documentoService.revelarDocumento).not.toHaveBeenCalled();
      expect(repositorio.criarLugar).not.toHaveBeenCalled();
    });

    it('quadro cheio é recusado antes de revelar', async () => {
      repositorio.contar.mockResolvedValue(500);
      await expect(revelar(MESTRE)).rejects.toThrow(BusinessException);
      expect(documentoService.revelarDocumento).not.toHaveBeenCalled();
    });

    it('se já está no quadro, não cria outro; só o que o mestre prendeu volta como chegada', async () => {
      const doMestre = lugar(1, { presoPeloMestre: true });
      repositorio.recuperarLugarPorItem.mockResolvedValue(doMestre);
      repositorio.recuperarLugar.mockResolvedValue(doMestre);
      expect((await revelar(MESTRE)).lugar.id).toBe(1);
      expect(repositorio.criarLugar).not.toHaveBeenCalled();
      expect(gateway.emitirQuadro).toHaveBeenCalledTimes(1);

      gateway.emitirQuadro.mockClear();
      repositorio.recuperarLugar.mockResolvedValue(lugar(1));
      await revelar(MESTRE);
      documentoService.recuperarDocumento.mockResolvedValue(documento(true));
      repositorio.recuperarLugar.mockResolvedValue(doMestre);
      await revelar(MESTRE);
      expect(gateway.emitirQuadro).not.toHaveBeenCalled();
    });

    it('sem espaço livre, cria a zona "Do mestre" uma vez e usa a existente depois', async () => {
      repositorio.listarLugares.mockResolvedValue([lugar(1)]);
      await revelar(MESTRE);
      expect(repositorio.criarZona).toHaveBeenCalledWith(
        expect.objectContaining({ quadro: TipoQuadroEnum.JOGADOR, nome: 'Do mestre' }),
      );
      expect(repositorio.criarLugar).toHaveBeenCalledWith(
        expect.objectContaining({ posicaoX: 0, posicaoY: 570 }),
      );

      repositorio.criarZona.mockClear();
      repositorio.listarZonas.mockResolvedValue([
        { tipo: TipoQuadroZonaEnum.REGIAO, nome: 'Do mestre', posicaoX: 0, posicaoY: 0 },
      ]);
      await revelar(MESTRE);
      expect(repositorio.criarZona).not.toHaveBeenCalled();
    });
  });

  describe('linha do tempo (quadro-09)', () => {
    const datar = (
      parcial: { quando?: unknown; linhaZonaId?: number | null },
      sub: number,
      id = 1,
    ) =>
      service.alterarQuandoLugar(
        {
          id,
          quando: { data: '2026-02-06', hora: '03:17' },
          linhaZonaId: null,
          ...parcial,
        } as never,
        usuario(sub),
      );
    const linha = (parcial: object = {}) => ({
      id: 30,
      campanhaId: CAMPANHA,
      quadro: TipoQuadroEnum.JOGADOR,
      tipo: TipoQuadroZonaEnum.LINHA_DO_TEMPO,
      nome: 'Linha do tempo',
      posicaoX: 0,
      posicaoY: 0,
      largura: null,
      ...parcial,
    });

    beforeEach(() => repositorio.recuperarZona.mockResolvedValue(linha()));

    it('grava o "Quando" em minutos, põe na linha e avisa quem vê', async () => {
      await datar({ linhaZonaId: 30 }, OUTRO);
      expect(repositorio.alterarQuandoLugar).toHaveBeenCalledWith({
        id: 1,
        quandoAno: 2026,
        quandoMes: 2,
        quandoDia: 6,
        quandoMinuto: 197,
        linhaZonaId: 30,
      });
      expect(repositorio.alterarPosicaoLugar).not.toHaveBeenCalled();
      expect(gateway.emitirQuadro).toHaveBeenCalledWith(
        'quadro:lugar-alterado',
        expect.objectContaining({ acao: { usuarioId: OUTRO, tipo: QuadroAcaoEnum.DATOU } }),
        { alvo: 'JOGADORES' },
      );
    });

    it('aceita dia e mês sem ano e sem hora', async () => {
      await datar({ quando: { data: '--02-06', hora: null } }, AUTOR);
      expect(repositorio.alterarQuandoLugar).toHaveBeenCalledWith(
        expect.objectContaining({ quandoAno: null, quandoMes: 2, quandoDia: 6, quandoMinuto: null }),
      );
    });

    it('recusa hora inválida, linha sem "Quando" e zona que não é linha deste quadro', async () => {
      await expect(datar({ quando: { data: '2026-02-30', hora: '10:00' } }, AUTOR)).rejects.toThrow(
        BusinessException,
      );
      await expect(datar({ quando: null, linhaZonaId: 30 }, AUTOR)).rejects.toThrow(
        BusinessException,
      );
      for (const zona of [
        linha({ tipo: TipoQuadroZonaEnum.REGIAO }),
        linha({ quadro: TipoQuadroEnum.MESTRE }),
        linha({ campanhaId: 99 }),
        null,
      ]) {
        repositorio.recuperarZona.mockResolvedValue(zona);
        await expect(datar({ linhaZonaId: 30 }, AUTOR)).rejects.toThrow(BusinessException);
      }
      expect(repositorio.alterarQuandoLugar).not.toHaveBeenCalled();
    });

    it('o mestre não data no quadro dos jogadores, nem o espectador', async () => {
      for (const sub of [MESTRE, ESPECTADOR]) {
        await expect(datar({}, sub)).rejects.toThrow(UnauthorizedAccessException);
      }
    });
  });

  describe('fios e categorias', () => {
    const ligar = (lugarOrigemId: number, lugarDestinoId: number, sub: number) =>
      service.criarFio({ campanhaId: CAMPANHA, lugarOrigemId, lugarDestinoId }, usuario(sub));

    it('fio entre quadros diferentes e para o mesmo lugar são 400', async () => {
      await expect(ligar(1, 4, MESTRE)).rejects.toThrow(BusinessException);
      await expect(ligar(1, 1, AUTOR)).rejects.toThrow(BusinessException);
    });

    it('fio que toca item privado vai só para o mestre e o autor', async () => {
      repositorio.recuperarFio.mockResolvedValue(fio(10, { destinoPrivadoAutorId: AUTOR }));
      await ligar(1, 2, AUTOR);
      expect(gateway.emitirQuadro).toHaveBeenCalledWith(
        'quadro:fio-alterado',
        expect.anything(),
        { alvo: 'PRIVADO', usuarioAutorId: AUTOR },
      );
    });

    const trecho = {
      tipo: QuadroAncoraTipoEnum.TRECHO,
      citacao: '  fechou   a sala ',
      indiceBloco: 2,
    };
    const folha = (id: number) =>
      lugar(id, {
        tipoItem: TipoQuadroItemEnum.PAGINA,
        pagina: { conteudoMarkdown: 'Ele **fechou a sala** cedo.' } as never,
      });
    const ligarTrecho = (ancoraOrigem: unknown) =>
      service.criarFio(
        {
          campanhaId: CAMPANHA,
          lugarOrigemId: 1,
          lugarDestinoId: 2,
          ancoraOrigem: ancoraOrigem as never,
        },
        usuario(AUTOR),
      );

    it('o fio de um trecho de página grava só os campos do contrato, normalizados', async () => {
      repositorio.recuperarLugar.mockImplementation(({ id }: { id: number }) => Promise.resolve(folha(id)));
      await ligarTrecho({ ...trecho, sobra: 'x' });
      expect(repositorio.criarFio).toHaveBeenCalledWith(
        expect.objectContaining({
          ancoraOrigem: {
            tipo: QuadroAncoraTipoEnum.TRECHO,
            citacao: 'fechou a sala',
            indiceBloco: 2,
          },
        }),
      );
    });

    it('trecho fora de uma página ou mal formado é 400', async () => {
      await expect(ligarTrecho(trecho)).rejects.toThrow(BusinessException);
      repositorio.recuperarLugar.mockImplementation(({ id }: { id: number }) => Promise.resolve(folha(id)));
      await expect(ligarTrecho({ ...trecho, citacao: 'nunca escrito' })).rejects.toThrow(
        BusinessException,
      );
      await expect(ligarTrecho({ ...trecho, citacao: '   ' })).rejects.toThrow(BusinessException);
      await expect(ligarTrecho({ ...trecho, indiceBloco: -1 })).rejects.toThrow(BusinessException);
      await expect(ligarTrecho({ tipo: QuadroAncoraTipoEnum.PONTO, x: 0, y: 0 })).rejects.toThrow(
        BusinessException,
      );
      expect(repositorio.criarFio).not.toHaveBeenCalled();
    });

    const ponto = { tipo: QuadroAncoraTipoEnum.PONTO as const, x: 0.2, y: 0.8, rotulo: '  porta  ' };
    const foto = (id: number) =>
      lugar(id, {
        tipoItem: TipoQuadroItemEnum.DOCUMENTO,
        documento: { id: 70, tipo: TipoDocumentoEnum.IMAGEM, revelado: true } as never,
      });

    it('o fio de um ponto sai de uma foto, com o rótulo aparado', async () => {
      repositorio.recuperarLugar.mockImplementation(({ id }: { id: number }) => Promise.resolve(foto(id)));
      await ligarTrecho({ ...ponto, sobra: 1 });
      expect(repositorio.criarFio).toHaveBeenCalledWith(
        expect.objectContaining({
          ancoraOrigem: { tipo: QuadroAncoraTipoEnum.PONTO, x: 0.2, y: 0.8, rotulo: 'porta' },
        }),
      );
    });

    it('ponto fora de uma foto ou fora da imagem é 400', async () => {
      await expect(ligarTrecho(ponto)).rejects.toThrow(BusinessException);
      repositorio.recuperarLugar.mockImplementation(({ id }: { id: number }) => Promise.resolve(foto(id)));
      await expect(ligarTrecho({ ...ponto, x: 1.2 })).rejects.toThrow(BusinessException);
      await expect(ligarTrecho({ ...ponto, rotulo: 'x'.repeat(41) })).rejects.toThrow(
        BusinessException,
      );
      expect(repositorio.criarFio).not.toHaveBeenCalled();
    });

    it('remarca o ponto só de um fio que já sai de um', async () => {
      const alterar = () =>
        service.alterarFio(
          { id: 10, rotulo: null, duvida: false, ancoraOrigem: { ...ponto, rotulo: ' ' } },
          usuario(AUTOR),
        );
      repositorio.recuperarFio.mockResolvedValue(fio(10));
      await expect(alterar()).rejects.toThrow(BusinessException);
      expect(repositorio.alterarFio).not.toHaveBeenCalled();

      repositorio.recuperarFio.mockResolvedValue(fio(10, { ancoraOrigem: ponto as never }));
      await alterar();
      expect(repositorio.alterarFio).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 10,
          ancoraOrigem: { tipo: QuadroAncoraTipoEnum.PONTO, x: 0.2, y: 0.8, rotulo: null },
        }),
      );
    });

    it('categoria de outro quadro é 400', async () => {
      repositorio.recuperarCategoria.mockResolvedValue({
        id: 9,
        campanhaId: CAMPANHA,
        quadro: TipoQuadroEnum.MESTRE,
      });
      await expect(
        service.alterarCategoriaLugar({ id: 1, categoriaId: 9 }, usuario(AUTOR)),
      ).rejects.toThrow(BusinessException);
    });
  });

  it('nenhum evento do quadro do mestre sai para a mesa', async () => {
    await service.alterarPosicaoLugar({ id: 4, posicaoX: 1, posicaoY: 1 }, usuario(MESTRE));
    await service.removerLugar({ id: 4 }, usuario(MESTRE));
    expect(gateway.emitirQuadro).toHaveBeenCalled();
    for (const [, evento, audiencia] of gateway.emitirQuadro.mock.calls) {
      expect((evento as { quadro: TipoQuadroEnum }).quadro).toBe(TipoQuadroEnum.MESTRE);
      expect(audiencia).toEqual({ alvo: 'MESTRE' });
    }
  });

  describe('quem fez o quê (quadro-06)', () => {
    const acoes = () =>
      gateway.emitirQuadro.mock.calls.map(([, evento]) => (evento as { acao?: object }).acao);

    it('mover e tirar levam o autor da ação, tirado do token', async () => {
      await service.alterarPosicaoLugar({ id: 1, posicaoX: 1, posicaoY: 1 }, usuario(AUTOR));
      expect(acoes()).toContainEqual({ usuarioId: AUTOR, tipo: 'MOVEU' });

      gateway.emitirQuadro.mockClear();
      await service.removerLugar({ id: 1 }, usuario(AUTOR));
      expect(acoes()).toContainEqual({ usuarioId: AUTOR, tipo: 'TIROU' });
    });
  });

  describe('páginas', () => {
    const paginaSolta = (id: number, parcial: object = {}) => ({
      id,
      campanhaId: CAMPANHA,
      quadroOrigem: TipoQuadroEnum.JOGADOR,
      tipo: TipoPaginaCadernoEnum.ESQUADRAO,
      titulo: 'Interrogatório',
      conteudoMarkdown: '',
      usuarioAutorId: null,
      autorNome: null,
      privado: false,
      createdDate: '2026-11-29T00:00:00.000000Z',
      updatedDate: '2026-11-29T00:00:00.000000Z',
      ...parcial,
    });

    it('a página solta privada chega ao autor e ao mestre, não aos outros', async () => {
      repositorio['listarPaginasSoltas'].mockResolvedValue([
        paginaSolta(200),
        paginaSolta(201, {
          tipo: TipoPaginaCadernoEnum.PRIVADA,
          privado: true,
          usuarioAutorId: AUTOR,
        }),
      ]);
      const ids = async (sub: number) =>
        (
          await service.recuperarQuadroJogadores({ campanhaId: CAMPANHA }, usuario(sub))
        ).paginasSoltas.map((pagina) => pagina.id);

      await expect(ids(AUTOR)).resolves.toEqual([200, 201]);
      await expect(ids(MESTRE)).resolves.toEqual([200, 201]);
      await expect(ids(OUTRO)).resolves.toEqual([200]);
      await expect(ids(ESPECTADOR)).resolves.toEqual([200]);
    });

    it('"+ Página" nasce compartilhada nos jogadores, privada no mestre e sem rotação', async () => {
      const entrada = { campanhaId: CAMPANHA, titulo: 'Nova página', posicaoX: 5, posicaoY: 6 };
      await service.criarPagina(entrada, usuario(AUTOR));
      await service.criarPagina(entrada, usuario(MESTRE)).catch(() => undefined);

      expect(paginaCadernoService.criarPaginaSemLugar.mock.calls.map(([dto]) => dto as unknown)).toEqual([
        { campanhaId: CAMPANHA, titulo: 'Nova página', compartilhada: true },
        { campanhaId: CAMPANHA, titulo: 'Nova página', compartilhada: false },
      ]);
      expect(repositorio['criarLugar']).toHaveBeenCalledWith(
        expect.objectContaining({ tipoItem: TipoQuadroItemEnum.PAGINA, rotacao: 0, itemId: 200 }),
      );
    });

    it('o espectador não cria página', async () => {
      await expect(
        service.criarPagina(
          { campanhaId: CAMPANHA, titulo: 'x', posicaoX: 0, posicaoY: 0 },
          usuario(ESPECTADOR),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedAccessException);
      expect(paginaCadernoService.criarPaginaSemLugar).not.toHaveBeenCalled();
    });

    it('tirar a página do quadro onde mora a anuncia como solta, com a audiência dela', async () => {
      repositorio['recuperarLugar'].mockResolvedValue(
        lugar(6, {
          tipoItem: TipoQuadroItemEnum.PAGINA,
          itemId: 200,
          pagina: paginaSolta(200),
        }),
      );
      repositorio['recuperarPagina'].mockResolvedValue(paginaSolta(200));

      await service.removerLugar({ id: 6 }, usuario(AUTOR));

      expect(gateway.emitirQuadro).toHaveBeenCalledWith(
        'quadro:item-alterado',
        expect.objectContaining({
          nota: null,
          pagina: expect.objectContaining({ id: 200 }) as unknown,
        }),
        { alvo: 'JOGADORES' },
      );
    });
  });

  // O pedido sem os campos é recusado antes de qualquer leitura ou gravação (P-164, P-169).
  it.each([
    ['criarFio', () => service.criarFio({ campanhaId: 1 } as never, { sub: 7 } as never)],
  ])('recusa %s sem os campos', async (_metodo, chamar) => {
    await expect(chamar()).rejects.toMatchObject({ response: { mensagem: 'Dados inválidos' } });
  });
});
