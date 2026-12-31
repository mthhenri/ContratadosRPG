import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { TipoCampanhaMembroPapelEnum, TipoUsuarioEnum } from '@contratados-rpg/shared/enums';
import { ResourceNotFoundException, UnauthorizedAccessException } from '../../../core/exceptions';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import type { CampanhaRepository } from '../../campanha/repositories/campanha.repository';
import type { CampanhaService } from '../../campanha/services/campanha.service';
import type { EncontroService } from '../../encontro/services/encontro.service';
import type { FichaService } from '../../ficha/services/ficha.service';
import type { RolagemRepository } from '../../rolagem/repositories/rolagem.repository';
import type { CenaService } from "../../cena/services/cena.service";
import type { CenaDocumentoService } from "../../cena/services/cena-documento.service";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import { CampanhaProjecaoService } from './campanha-projecao.service';
import { RolagemIdentidadeService } from '../../rolagem/services/rolagem-identidade.service';

interface CampanhaRepositorioDublado {
  recuperarPorId: ReturnType<typeof vi.fn>;
}

interface CampanhaServicoDublado {
  listarMembrosComoAlvo: ReturnType<typeof vi.fn>;
  validarMembro: ReturnType<typeof vi.fn>;
  ehEspectador: ReturnType<typeof vi.fn>;
  ehMestre: ReturnType<typeof vi.fn>;
}

interface EncontroServicoDublado {
  recuperarEncontroAtivoParaEspectador: Mock<(dto: { campanhaId: number }) => Promise<unknown>>;
  recuperarEncontroAtivoParaAlvo: ReturnType<typeof vi.fn>;
}

interface FichaServicoDublado {
  avaliarIdentidadeRolagem: ReturnType<typeof vi.fn<FichaService['avaliarIdentidadeRolagem']>>;
  listarFichasParaAlvo: ReturnType<typeof vi.fn>;
  listarFichasParaEspectador: ReturnType<typeof vi.fn>;
  recuperarFichaParaAlvo: ReturnType<typeof vi.fn>;
}

interface RolagemRepositorioDublado {
  listarPublicasPorCampanha: ReturnType<typeof vi.fn>;
  listarPorCampanha: ReturnType<typeof vi.fn>;
}

const usuarioMestre: JwtPayload = { sub: 7, login: 'mestre', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };
const usuarioEspectador: JwtPayload = { sub: 42, login: 'olheiro', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };
const usuarioJogador: JwtPayload = { sub: 55, login: 'agente', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };

const campanhaPersistida = {
  id: 3,
  nome: 'Contenção Alfa',
  descricao: 'Missão inaugural',
  codigoConvite: 'ABCD2345',
  codigoConviteEspectador: 'WXYZ6789',
  naBase: true,
};

describe('CampanhaProjecaoService', () => {
  let campanhaRepositorio: CampanhaRepositorioDublado;
  let campanhaServico: CampanhaServicoDublado;
  let encontroServico: EncontroServicoDublado;
  let fichaServico: FichaServicoDublado;
  let rolagemRepositorio: RolagemRepositorioDublado;
  let service: CampanhaProjecaoService;

  beforeEach(() => {
    campanhaRepositorio = { recuperarPorId: vi.fn() };
    campanhaServico = {
      listarMembrosComoAlvo: vi.fn().mockResolvedValue([]),
      validarMembro: vi.fn(),
      ehEspectador: vi.fn((papel: TipoCampanhaMembroPapelEnum) => papel === TipoCampanhaMembroPapelEnum.ESPECTADOR),
      ehMestre: vi.fn((papel: TipoCampanhaMembroPapelEnum) => papel === TipoCampanhaMembroPapelEnum.MESTRE),
    };
    encontroServico = {
      recuperarEncontroAtivoParaEspectador: vi.fn().mockResolvedValue(null),
      recuperarEncontroAtivoParaAlvo: vi.fn().mockResolvedValue(null),
    };
    fichaServico = {
      avaliarIdentidadeRolagem: vi.fn().mockResolvedValue(false),
      listarFichasParaAlvo: vi.fn(),
      listarFichasParaEspectador: vi.fn().mockResolvedValue([]),
      recuperarFichaParaAlvo: vi.fn(),
    };
    rolagemRepositorio = { listarPublicasPorCampanha: vi.fn(), listarPorCampanha: vi.fn() };
    service = new CampanhaProjecaoService(
      campanhaRepositorio as unknown as CampanhaRepository,
      campanhaServico as unknown as CampanhaService,
      encontroServico as unknown as EncontroService,
      fichaServico as unknown as FichaService,
      rolagemRepositorio as unknown as RolagemRepository,
      {
        recuperarCenaAtivaParaEspectador: vi.fn(async (dto: { campanhaId: number }) => {
          const encontro = await encontroServico.recuperarEncontroAtivoParaEspectador(dto) as
            EncontroRecuperadoDto | null;
          return encontro ? { id: 9, encontro } : null;
        }),
      } as unknown as CenaService,
      {} as CenaDocumentoService,
      new RolagemIdentidadeService(fichaServico as unknown as FichaService),
    );
  });

  describe('recuperarPainelEspectador', () => {
    it('devolve identidade segura + feed público para ESPECTADOR', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      const feed = { itens: [], totalItens: 0, paginaAtual: 1, totalPaginas: 0 };
      rolagemRepositorio.listarPublicasPorCampanha.mockResolvedValue(feed);

      const resultado = await service.recuperarPainelEspectador(
        { campanhaId: 3, pagina: 1, itensPorPagina: 20 },
        usuarioEspectador,
      );

      expect(rolagemRepositorio.listarPublicasPorCampanha).toHaveBeenCalledWith({
        campanhaId: 3,
        pagina: 1,
        itensPorPagina: 20,
      });
      expect(resultado).toEqual({
        campanha: { id: 3, nome: 'Contenção Alfa', descricao: 'Missão inaugural', naBase: true },
        rolagens: feed,
        encontroAtivo: null,
        cenaAtiva: null,
        fichas: [],
        membros: [],
      });
    });

    it('inclui o painel de jogadores (m8-07) — fichas via listarFichasParaEspectador (nunca a matriz de dono) e membros para resolver nome', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      rolagemRepositorio.listarPublicasPorCampanha.mockResolvedValue({
        itens: [],
        totalItens: 0,
        paginaAtual: 1,
        totalPaginas: 0,
      });
      const fichasDoPainel = [{ id: 5, nome: 'Agente Beta' }];
      fichaServico.listarFichasParaEspectador.mockResolvedValue(fichasDoPainel);
      const membrosDoPainel = [
        { usuarioId: usuarioJogador.sub, nome: 'Agente Beta', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] },
      ];
      campanhaServico.listarMembrosComoAlvo.mockResolvedValue(membrosDoPainel);

      const resultado = await service.recuperarPainelEspectador(
        { campanhaId: 3, pagina: 1, itensPorPagina: 20 },
        usuarioEspectador,
      );

      // Diferente de `recuperarPreviaJogador`: nenhum `usuarioAlvoId` — o recorte de fichas não
      // depende de quem pede (é o mesmo cerne da paridade espectador/mestre-em-prévia).
      expect(fichaServico.listarFichasParaEspectador).toHaveBeenCalledWith({ campanhaId: 3 });
      expect(campanhaServico.listarMembrosComoAlvo).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAtivoId: usuarioEspectador.sub,
        usuarioAtivoEhMestre: false,
      }, campanhaPersistida);
      expect(resultado.fichas).toBe(fichasDoPainel);
      expect(resultado.membros).toBe(membrosDoPainel);
    });

    it('o recorte de fichas não depende de quem pede — mesma chamada para ESPECTADOR e MESTRE em prévia', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      rolagemRepositorio.listarPublicasPorCampanha.mockResolvedValue({
        itens: [],
        totalItens: 0,
        paginaAtual: 1,
        totalPaginas: 0,
      });

      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      await service.recuperarPainelEspectador({ campanhaId: 3, pagina: 1, itensPorPagina: 20 }, usuarioEspectador);

      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      await service.recuperarPainelEspectador({ campanhaId: 3, pagina: 1, itensPorPagina: 20 }, usuarioMestre);

      expect(fichaServico.listarFichasParaEspectador).toHaveBeenNthCalledWith(1, { campanhaId: 3 });
      expect(fichaServico.listarFichasParaEspectador).toHaveBeenNthCalledWith(2, { campanhaId: 3 });
    });

    it('inclui o encontro ativo redigido para espectador (m8-05) — mesmo método para ESPECTADOR e MESTRE em prévia', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      rolagemRepositorio.listarPublicasPorCampanha.mockResolvedValue({
        itens: [],
        totalItens: 0,
        paginaAtual: 1,
        totalPaginas: 0,
      });
      const encontroRedigido = { id: 9, campanhaId: 3, status: 'ATIVO' };
      encontroServico.recuperarEncontroAtivoParaEspectador.mockResolvedValue(encontroRedigido);

      const resultado = await service.recuperarPainelEspectador(
        { campanhaId: 3, pagina: 1, itensPorPagina: 20 },
        usuarioEspectador,
      );

      expect(encontroServico.recuperarEncontroAtivoParaEspectador).toHaveBeenCalledWith({ campanhaId: 3 });
      expect(resultado.encontroAtivo).toBe(encontroRedigido);
    });

    it('devolve o mesmo payload para o MESTRE em modo de prévia — sem dado extra de mestre', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      const feed = { itens: [], totalItens: 0, paginaAtual: 1, totalPaginas: 0 };
      rolagemRepositorio.listarPublicasPorCampanha.mockResolvedValue(feed);

      const resultado = await service.recuperarPainelEspectador(
        { campanhaId: 3, pagina: 1, itensPorPagina: 20 },
        usuarioMestre,
      );

      expect(resultado).not.toHaveProperty('codigoConvite');
      expect(resultado).not.toHaveProperty('codigoConviteEspectador');
      expect(resultado.rolagens).toEqual(feed);
    });

    it('lança UnauthorizedAccessException para JOGADOR (não é espectador nem prévia de mestre)', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.recuperarPainelEspectador({ campanhaId: 3, pagina: 1, itensPorPagina: 20 }, usuarioJogador),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(rolagemRepositorio.listarPublicasPorCampanha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.recuperarPainelEspectador({ campanhaId: 99, pagina: 1, itensPorPagina: 20 }, usuarioEspectador),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('recuperarPreviaJogador', () => {
    it('reserva a identidade para B e para prévia S mesmo autenticada como mestre; A preserva', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      fichaServico.listarFichasParaAlvo.mockResolvedValue([]);
      const rolagem = { id: 8, fichaId: 11, encontroCombatenteId: 21, nomeFicha: 'Segredo', corFicha: '#123456' };
      rolagemRepositorio.listarPorCampanha.mockResolvedValue([rolagem]);
      rolagemRepositorio.listarPublicasPorCampanha.mockResolvedValue({ itens: [rolagem], totalItens: 1, paginaAtual: 1, totalPaginas: 1 });
      fichaServico.avaliarIdentidadeRolagem.mockImplementation(({ usuarioId }: { usuarioId: number | null }) => Promise.resolve(usuarioId !== 10));
      const paraB = await service.recuperarPreviaJogador({ campanhaId: 3, usuarioAlvoId: 55 }, usuarioMestre);
      const paraA = await service.recuperarPreviaJogador({ campanhaId: 3, usuarioAlvoId: 10 }, usuarioMestre);
      const paraS = await service.recuperarPainelEspectador({ campanhaId: 3, pagina: 1, itensPorPagina: 20 }, usuarioMestre);
      const reservada = { ...rolagem, fichaId: null, encontroCombatenteId: null, nomeFicha: null, corFicha: null, identidadeReservada: true };
      expect(paraB.rolagens).toEqual([reservada]);
      expect(paraS.rolagens.itens).toEqual([reservada]);
      expect(paraA.rolagens).toEqual([rolagem]);
      expect(fichaServico.avaliarIdentidadeRolagem).toHaveBeenCalledWith({ fichaId: 11, usuarioId: null });
    });

    it('devolve fichas/membros/feed/capacidade calculados com a identidade do alvo', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      const fichasDoAlvo = [{ id: 5, nome: 'Agente Beta' }];
      fichaServico.listarFichasParaAlvo.mockResolvedValue(fichasDoAlvo);
      const membrosParaAlvo = [{ usuarioId: usuarioJogador.sub, nome: 'Agente Beta', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] }];
      campanhaServico.listarMembrosComoAlvo.mockResolvedValue(membrosParaAlvo);
      const feedDoAlvo = [{ id: 1, rotulo: 'Luta' }];
      rolagemRepositorio.listarPorCampanha.mockResolvedValue(feedDoAlvo);

      const resultado = await service.recuperarPreviaJogador(
        { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub },
        usuarioMestre,
      );

      expect(fichaServico.listarFichasParaAlvo).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAlvoId: usuarioJogador.sub,
      });
      // Identidade de VIEWER passada ao repositório é a do alvo, nunca a do mestre requisitante
      // (`usuarioAtivoEhMestre: false` mesmo o requisitante real sendo mestre) — é o cerne do m8-04.
      expect(campanhaServico.listarMembrosComoAlvo).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAtivoId: usuarioJogador.sub,
        usuarioAtivoEhMestre: false,
      }, campanhaPersistida);
      expect(rolagemRepositorio.listarPorCampanha).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioJogador.sub,
        ehMestre: false,
      });
      expect(resultado).toEqual({
        campanha: { id: 3, nome: 'Contenção Alfa', descricao: 'Missão inaugural', naBase: true },
        fichas: fichasDoAlvo,
        membros: membrosParaAlvo,
        rolagens: feedDoAlvo,
        podeAcessarInventarioEsquadrao: true,
        encontroAtivo: null,
      });
    });

    it('inclui o encontro ativo redigido com a identidade do alvo (m8-05), nunca do mestre requisitante', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      fichaServico.listarFichasParaAlvo.mockResolvedValue([]);
      campanhaServico.listarMembrosComoAlvo.mockResolvedValue([]);
      rolagemRepositorio.listarPorCampanha.mockResolvedValue([]);
      const encontroRedigido = { id: 9, campanhaId: 3, status: 'ATIVO' };
      encontroServico.recuperarEncontroAtivoParaAlvo.mockResolvedValue(encontroRedigido);

      const resultado = await service.recuperarPreviaJogador(
        { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub },
        usuarioMestre,
      );

      expect(encontroServico.recuperarEncontroAtivoParaAlvo).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAlvoId: usuarioJogador.sub,
      });
      expect(resultado.encontroAtivo).toBe(encontroRedigido);
    });

    it('lança UnauthorizedAccessException quando o requisitante não é mestre', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.recuperarPreviaJogador({ campanhaId: 3, usuarioAlvoId: 99 }, usuarioJogador),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaServico.listarFichasParaAlvo).not.toHaveBeenCalled();
    });

    it('propaga a rejeição de FichaService quando o alvo não é JOGADOR ativo', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      fichaServico.listarFichasParaAlvo.mockRejectedValue(new UnauthorizedAccessException());

      await expect(
        service.recuperarPreviaJogador({ campanhaId: 3, usuarioAlvoId: usuarioEspectador.sub }, usuarioMestre),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(rolagemRepositorio.listarPorCampanha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.recuperarPreviaJogador({ campanhaId: 99, usuarioAlvoId: 55 }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('capacidade de inventário reflete naBase=false', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: false });
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      fichaServico.listarFichasParaAlvo.mockResolvedValue([]);
      rolagemRepositorio.listarPorCampanha.mockResolvedValue([]);

      const resultado = await service.recuperarPreviaJogador(
        { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub },
        usuarioMestre,
      );

      expect(resultado.podeAcessarInventarioEsquadrao).toBe(false);
    });
  });

  describe('recuperarFichaPreviaJogador', () => {
    it('delega a FichaService.recuperarFichaParaAlvo e devolve a ficha', async () => {
      const fichaParaAlvo = { id: 5, campanhaId: 3, usuarioId: usuarioJogador.sub, nome: 'Agente Beta' };
      fichaServico.recuperarFichaParaAlvo.mockResolvedValue(fichaParaAlvo);

      const resultado = await service.recuperarFichaPreviaJogador(
        { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub, fichaId: 5 },
        usuarioMestre,
      );

      expect(fichaServico.recuperarFichaParaAlvo).toHaveBeenCalledWith(
        { fichaId: 5, usuarioAlvoId: usuarioJogador.sub },
        usuarioMestre,
      );
      expect(resultado).toBe(fichaParaAlvo);
    });

    it('propaga UnauthorizedAccessException de FichaService (requisitante não-mestre, alvo não-JOGADOR ou sem acesso)', async () => {
      fichaServico.recuperarFichaParaAlvo.mockRejectedValue(new UnauthorizedAccessException());

      await expect(
        service.recuperarFichaPreviaJogador(
          { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub, fichaId: 5 },
          usuarioJogador,
        ),
      ).rejects.toThrow(UnauthorizedAccessException);
    });

    it('lança ResourceNotFoundException quando a ficha pertence a outra campanha (defesa em profundidade do :id)', async () => {
      fichaServico.recuperarFichaParaAlvo.mockResolvedValue({
        id: 5,
        campanhaId: 99,
        usuarioId: usuarioJogador.sub,
        nome: 'Agente Beta',
      });

      await expect(
        service.recuperarFichaPreviaJogador(
          { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub, fichaId: 5 },
          usuarioMestre,
        ),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('projeções estreitas de encontro ativo', () => {
    it('devolve o encontro redigido para espectador e aceita mestre em prévia', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      encontroServico.recuperarEncontroAtivoParaEspectador.mockResolvedValue(null);

      await expect(
        service.recuperarEncontroAtivoPainelEspectador(
          { campanhaId: 3, pagina: 1, itensPorPagina: 1 },
          usuarioEspectador,
        ),
      ).resolves.toBeNull();

      expect(encontroServico.recuperarEncontroAtivoParaEspectador).toHaveBeenCalledWith({ campanhaId: 3 });
    });

    it('exige mestre para prévia e valida o alvo antes de buscar o encontro', async () => {
      campanhaRepositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      fichaServico.listarFichasParaAlvo.mockResolvedValue([]);
      encontroServico.recuperarEncontroAtivoParaAlvo.mockResolvedValue(null);

      await expect(
        service.recuperarEncontroAtivoPreviaJogador(
          { campanhaId: 3, usuarioAlvoId: usuarioJogador.sub },
          usuarioMestre,
        ),
      ).resolves.toBeNull();
      expect(fichaServico.listarFichasParaAlvo).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAlvoId: usuarioJogador.sub,
      });

      campanhaServico.validarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      await expect(
        service.recuperarEncontroAtivoPreviaJogador({ campanhaId: 3, usuarioAlvoId: 99 }, usuarioJogador),
      ).rejects.toThrow(UnauthorizedAccessException);
    });
  });
});
