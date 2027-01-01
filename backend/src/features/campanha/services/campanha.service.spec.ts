import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ItemCategoriaEnum, TipoCampanhaMembroPapelEnum, TipoMotorEnum, TipoUsuarioEnum } from '@contratados-rpg/shared/enums';

// randomBytes dublado para tornar o código de convite determinístico no teste. Os bytes
// 0..7 mapeiam para os 8 primeiros caracteres do alfabeto de convite → 'ABCDEFGH'. randomUUID
// dublado para o id de item novo do inventário de esquadrão (adicionarItemInventario).
vi.mock('node:crypto', () => ({
  randomBytes: vi.fn(() => Buffer.from([0, 1, 2, 3, 4, 5, 6, 7])),
  randomUUID: vi.fn(() => 'uuid-fixo-teste'),
}));
import type { CampanhaRecuperadaDto, CampanhaResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import { criarFichaVazia } from '@contratados-rpg/shared/motores/v5/gravacao';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../../core/exceptions';
import { contextoMotor } from '../../../core/motor';
import type { CampanhaGateway } from '../../../core/gateway/campanha.gateway';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import type { CampanhaRepository } from '../repositories/campanha.repository';
import { CampanhaService } from './campanha.service';

interface RepositorioDublado {
  criarCampanha: ReturnType<typeof vi.fn>;
  criarMembro: ReturnType<typeof vi.fn>;
  listarPorUsuario: ReturnType<typeof vi.fn>;
  recuperarPorCodigoConviteOuEspectador: ReturnType<typeof vi.fn>;
  recuperarPorId: ReturnType<typeof vi.fn>;
  recuperarMembro: ReturnType<typeof vi.fn>;
  alterarCampanha: ReturnType<typeof vi.fn>;
  alterarConvite: ReturnType<typeof vi.fn>;
  alterarConviteEspectador: ReturnType<typeof vi.fn>;
  alterarPapelMembro: ReturnType<typeof vi.fn>;
  listarMembros: ReturnType<typeof vi.fn>;
  excluirCampanha: ReturnType<typeof vi.fn>;
  removerMembro: ReturnType<typeof vi.fn>;
  transferirMestre: ReturnType<typeof vi.fn>;
  alterarEstado: ReturnType<typeof vi.fn>;
  recuperarInventario: ReturnType<typeof vi.fn>;
  alterarInventario: ReturnType<typeof vi.fn>;
}

interface CampanhaGatewayDublado {
  emitirMembroEntrou: ReturnType<typeof vi.fn>;
  emitirEstadoAlterado: ReturnType<typeof vi.fn>;
  emitirInventarioAlterado: ReturnType<typeof vi.fn>;
  emitirPapelMembroAlterado: ReturnType<typeof vi.fn>;
  recalibrarSalasCampanhaUsuario: ReturnType<typeof vi.fn>;
}

describe('CampanhaService', () => {
  let repositorio: RepositorioDublado;
  let campanhaGateway: CampanhaGatewayDublado;
  let service: CampanhaService;

  const usuarioMestre: JwtPayload = { sub: 7, login: 'senhor.contratados', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };
  const usuarioNaoMestre: JwtPayload = { sub: 42, login: 'agente.novato', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };

  const campanhaPersistida: CampanhaRecuperadaDto = {
    id: 3,
    nome: 'Contenção Alfa',
    descricao: 'Missão inaugural',
    codigoConvite: 'ABCD2345',
    codigoConviteEspectador: 'WXYZ6789',
    naBase: true,
  };

  /** Combatente Guerreiro de Nível 7 sem equipamento: Vida máxima 97, o exemplo do livro. */
  const vazia = criarFichaVazia('Agente');
  const { escolhas, estado, ajustes, textos } = vazia;
  const agenteCinco = {
    escolhas: { ...escolhas, nivel: 7, atributos: { ...escolhas.atributos, VIGOR: 4 } },
    estado: { ...estado, vidaAtual: 60, energiaAtual: 20 },
    ajustes,
    textos,
  };

  beforeEach(() => {
    repositorio = {
      criarCampanha: vi.fn(),
      criarMembro: vi.fn(),
      listarPorUsuario: vi.fn(),
      recuperarPorCodigoConviteOuEspectador: vi.fn(),
      recuperarPorId: vi.fn(),
      recuperarMembro: vi.fn(),
      alterarCampanha: vi.fn(),
      alterarConvite: vi.fn(),
      alterarConviteEspectador: vi.fn(),
      alterarPapelMembro: vi.fn(),
      listarMembros: vi.fn(),
      excluirCampanha: vi.fn(),
      removerMembro: vi.fn(),
      transferirMestre: vi.fn(),
      alterarEstado: vi.fn(),
      recuperarInventario: vi.fn(),
      alterarInventario: vi.fn(),
    };
    campanhaGateway = {
      emitirMembroEntrou: vi.fn(),
      emitirEstadoAlterado: vi.fn(),
      emitirInventarioAlterado: vi.fn(),
      emitirPapelMembroAlterado: vi.fn(),
      recalibrarSalasCampanhaUsuario: vi.fn().mockResolvedValue(undefined),
    };
    service = new CampanhaService(
      repositorio as unknown as CampanhaRepository,
      campanhaGateway as unknown as CampanhaGateway,
      { execute: vi.fn((operacao: () => unknown) => operacao()) } as never,
    );
  });

  describe('criarCampanha', () => {
    it('a campanha nasce com a versão do site que a criou (m15-01)', async () => {
      repositorio.criarCampanha.mockResolvedValue({ id: 4 });
      await contextoMotor.run(TipoMotorEnum.V5, () =>
        service.criarCampanha({ nome: 'Cinco' }, usuarioMestre));
      expect(repositorio.criarCampanha)
        .toHaveBeenCalledWith(expect.objectContaining({ motor: TipoMotorEnum.V5 }));
      expect(repositorio.criarMembro).toHaveBeenCalledWith({
        campanhaId: 4, usuarioId: usuarioMestre.sub, papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
    });

    it('cria a campanha e o campanha_membro do criador com papel MESTRE', async () => {
      repositorio.criarCampanha.mockResolvedValue({
        id: 3,
        nome: 'Contenção Alfa',
        descricao: 'Missão inaugural',
        codigoConvite: 'ABCD2345',
        codigoConviteEspectador: 'WXYZ6789',
      });
      repositorio.criarMembro.mockResolvedValue(undefined);

      const resultado = await service.criarCampanha(
        { nome: 'Contenção Alfa', descricao: 'Missão inaugural' },
        usuarioMestre,
      );

      expect(repositorio.criarCampanha).toHaveBeenCalledTimes(1);
      expect(repositorio.criarCampanha).toHaveBeenCalledWith({
        nome: 'Contenção Alfa',
        descricao: 'Missão inaugural',
        // randomBytes dublado devolve sempre o mesmo buffer — os dois convites saem iguais
        // neste teste determinístico; em produção cada chamada usa bytes aleatórios distintos.
        codigoConvite: 'ABCDEFGH',
        codigoConviteEspectador: 'ABCDEFGH',
        motor: TipoMotorEnum.V4,
      });

      expect(repositorio.criarMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioMestre.sub,
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      expect(resultado).toEqual({
        id: 3,
        nome: 'Contenção Alfa',
        descricao: 'Missão inaugural',
        codigoConvite: 'ABCD2345',
        codigoConviteEspectador: 'WXYZ6789',
      });
    });
  });

  describe('listarCampanhas', () => {
    it('devolve as campanhas de que o usuário é membro, já enriquecidas pelo repositório', async () => {
      const campanhas: CampanhaResumoDto[] = [
        {
          id: 3,
          nome: 'Contenção Alfa',
          descricao: null,
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
          totalMembros: 4,
          totalFichas: 6,
          temFichaCritica: false,
          fichaCriticaNome: null,
          minhaFichaResumo: null,
          codigoConvite: 'ABCD2345',
          codigoConviteEspectador: 'WXYZ6789',
          alteradoEm: '2026-07-29T01:48:01.082Z',
        },
      ];
      repositorio.listarPorUsuario.mockResolvedValue(campanhas);

      const resultado = await service.listarCampanhas({ usuarioId: usuarioMestre.sub });

      expect(repositorio.listarPorUsuario)
        .toHaveBeenCalledWith({ usuarioId: usuarioMestre.sub, motor: TipoMotorEnum.V4 });
      expect(resultado).toEqual(campanhas);
    });

    it('pede ao banco a versão das regras do site (m13-03)', async () => {
      repositorio.listarPorUsuario.mockResolvedValue([]);
      await contextoMotor.run(TipoMotorEnum.V5, () =>
        service.listarCampanhas({ usuarioId: usuarioMestre.sub }));
      expect(repositorio.listarPorUsuario)
        .toHaveBeenCalledWith({ usuarioId: usuarioMestre.sub, motor: TipoMotorEnum.V5 });
    });

    it('calcula a Vida máxima da ficha 5.0.0 do jogador e não devolve o documento (m15-01)', async () => {
      repositorio.listarPorUsuario.mockResolvedValue([{
        id: 4,
        motor: TipoMotorEnum.V5,
        minhaFichaResumo: { nome: 'Agente', vidaAtual: 60, vidaMaxima: null },
        minhaFichaDadosMotor: agenteCinco,
      }]);
      const resultado = await service.listarCampanhas({ usuarioId: usuarioNaoMestre.sub });
      expect(resultado).toEqual([{
        id: 4,
        motor: TipoMotorEnum.V5,
        minhaFichaResumo: { nome: 'Agente', vidaAtual: 60, vidaMaxima: 97 },
      }]);
    });
  });

  describe('recuperarCampanha', () => {
    it('devolve a campanha com os dois convites quando o usuário é MESTRE', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });

      const resultado = await service.recuperarCampanha({ id: 3 }, usuarioMestre);

      expect(resultado).toBe(campanhaPersistida);
      expect(resultado.codigoConvite).toBe('ABCD2345');
      expect(resultado.codigoConviteEspectador).toBe('WXYZ6789');
    });

    it('devolve a campanha com os dois convites nulos quando o usuário é JOGADOR (P-046)', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      const resultado = await service.recuperarCampanha({ id: 3 }, usuarioNaoMestre);

      expect(repositorio.recuperarMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioNaoMestre.sub,
      });
      expect(resultado).not.toBe(campanhaPersistida);
      expect(resultado.codigoConvite).toBeNull();
      expect(resultado.codigoConviteEspectador).toBeNull();
      expect(resultado.id).toBe(campanhaPersistida.id);
      expect(resultado.nome).toBe(campanhaPersistida.nome);
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.recuperarCampanha({ id: 99 }, usuarioMestre)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('lança UnauthorizedAccessException quando o usuário não é membro', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue(null);

      await expect(service.recuperarCampanha({ id: 3 }, usuarioNaoMestre)).rejects.toThrow(
        UnauthorizedAccessException,
      );
    });

    it('lança UnauthorizedAccessException quando o usuário é ESPECTADOR (m8-02)', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(service.recuperarCampanha({ id: 3 }, usuarioNaoMestre)).rejects.toThrow(
        UnauthorizedAccessException,
      );
    });
  });

  describe('validarAcessoSalaCampanha (m8-02, gate do CampanhaGateway)', () => {
    it('devolve o vínculo quando o usuário é ESPECTADOR — diferente de recuperarCampanha', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      const vinculoEspectador = { papel: TipoCampanhaMembroPapelEnum.ESPECTADOR };
      repositorio.recuperarMembro.mockResolvedValue(vinculoEspectador);

      const resultado = await service.validarAcessoSalaCampanha({ id: 3 }, usuarioNaoMestre);

      expect(resultado).toBe(vinculoEspectador);
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.validarAcessoSalaCampanha({ id: 99 }, usuarioNaoMestre),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('lança UnauthorizedAccessException quando o usuário não é membro', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue(null);

      await expect(
        service.validarAcessoSalaCampanha({ id: 3 }, usuarioNaoMestre),
      ).rejects.toThrow(UnauthorizedAccessException);
    });
  });

  describe('alterarCampanha', () => {
    it('altera a campanha quando o usuário é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      const campanhaAlterada = {
        id: 3,
        nome: 'Contenção Beta',
        descricao: null,
        codigoConvite: 'ABCD2345',
      };
      repositorio.alterarCampanha.mockResolvedValue(campanhaAlterada);

      const resultado = await service.alterarCampanha(
        { id: 3, nome: 'Contenção Beta' },
        usuarioMestre,
      );

      expect(repositorio.alterarCampanha).toHaveBeenCalledWith({ id: 3, nome: 'Contenção Beta' });
      expect(resultado).toBe(campanhaAlterada);
    });

    it('lança UnauthorizedAccessException quando o usuário não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.alterarCampanha({ id: 3, nome: 'Contenção Beta' }, usuarioNaoMestre),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(repositorio.alterarCampanha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.alterarCampanha({ id: 99, nome: 'Contenção Beta' }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.recuperarMembro).not.toHaveBeenCalled();
    });
  });

  describe('excluirCampanha', () => {
    it('exclui a campanha quando o usuário é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      repositorio.excluirCampanha.mockResolvedValue(undefined);

      await service.excluirCampanha({ id: 3 }, usuarioMestre);

      expect(repositorio.excluirCampanha).toHaveBeenCalledWith({ id: 3 });
    });

    it('lança UnauthorizedAccessException quando o usuário não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue(null);

      await expect(service.excluirCampanha({ id: 3 }, usuarioNaoMestre)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(repositorio.excluirCampanha).not.toHaveBeenCalled();
    });
  });

  describe('entrarCampanha (m8-02, dois códigos)', () => {
    it.each([
      { campanha: TipoMotorEnum.V5, site: TipoMotorEnum.V4, versao: '5.0.0' },
      { campanha: TipoMotorEnum.V4, site: TipoMotorEnum.V5, versao: '4.1.4' },
    ])('recusa convite de campanha $campanha pelo site $site (m13-03)', async ({ campanha, site, versao }) => {
      repositorio.recuperarPorCodigoConviteOuEspectador.mockResolvedValue({
        id: 3, nome: 'x', descricao: null, papel: TipoCampanhaMembroPapelEnum.JOGADOR, motor: campanha,
      });
      const erro: unknown = await contextoMotor.run(site, () =>
        service.entrarCampanha({ codigoConvite: 'ABCD2345' }, usuarioNaoMestre)
          .then(() => null, (motivo: unknown) => motivo));
      expect(erro).toBeInstanceOf(BusinessException);
      expect((erro as BusinessException).getResponse()).toMatchObject({
        mensagem: `Este convite é de uma campanha das regras ${versao}. Abra o site dessa versão para entrar.`,
      });
      expect(repositorio.criarMembro).not.toHaveBeenCalled();
    });

    it('cria o campanha_membro do ingressante com papel JOGADOR pelo código de jogador', async () => {
      repositorio.recuperarPorCodigoConviteOuEspectador.mockResolvedValue({
        id: campanhaPersistida.id,
        nome: campanhaPersistida.nome,
        descricao: campanhaPersistida.descricao,
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      repositorio.recuperarMembro.mockResolvedValue(null);
      repositorio.criarMembro.mockResolvedValue(undefined);

      const resultado = await service.entrarCampanha(
        { codigoConvite: 'ABCD2345' },
        usuarioNaoMestre,
      );

      expect(repositorio.recuperarPorCodigoConviteOuEspectador).toHaveBeenCalledWith({
        codigoConvite: 'ABCD2345',
      });
      expect(repositorio.criarMembro).toHaveBeenCalledWith({
        campanhaId: campanhaPersistida.id,
        usuarioId: usuarioNaoMestre.sub,
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      expect(campanhaGateway.emitirMembroEntrou).toHaveBeenCalledWith({
        campanhaId: campanhaPersistida.id,
        usuarioId: usuarioNaoMestre.sub,
      });
      expect(resultado).toEqual({
        id: campanhaPersistida.id,
        nome: campanhaPersistida.nome,
        descricao: campanhaPersistida.descricao,
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
    });

    it('cria o campanha_membro do ingressante com papel ESPECTADOR pelo código de espectador', async () => {
      repositorio.recuperarPorCodigoConviteOuEspectador.mockResolvedValue({
        id: campanhaPersistida.id,
        nome: campanhaPersistida.nome,
        descricao: campanhaPersistida.descricao,
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });
      repositorio.recuperarMembro.mockResolvedValue(null);
      repositorio.criarMembro.mockResolvedValue(undefined);

      const resultado = await service.entrarCampanha(
        { codigoConvite: 'WXYZ6789' },
        usuarioNaoMestre,
      );

      expect(repositorio.criarMembro).toHaveBeenCalledWith({
        campanhaId: campanhaPersistida.id,
        usuarioId: usuarioNaoMestre.sub,
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });
      expect(resultado.papel).toBe(TipoCampanhaMembroPapelEnum.ESPECTADOR);
    });

    it('lança ResourceNotFoundException quando nenhum dos dois códigos existe', async () => {
      repositorio.recuperarPorCodigoConviteOuEspectador.mockResolvedValue(null);

      await expect(
        service.entrarCampanha({ codigoConvite: 'INVALIDO' }, usuarioNaoMestre),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.criarMembro).not.toHaveBeenCalled();
    });

    it('lança BusinessException quando o usuário já é membro (mesmo tentando trocar de papel pelo outro código)', async () => {
      repositorio.recuperarPorCodigoConviteOuEspectador.mockResolvedValue({
        id: campanhaPersistida.id,
        nome: campanhaPersistida.nome,
        descricao: campanhaPersistida.descricao,
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.entrarCampanha({ codigoConvite: 'WXYZ6789' }, usuarioNaoMestre),
      ).rejects.toThrow(BusinessException);

      expect(repositorio.criarMembro).not.toHaveBeenCalled();
    });
  });

  describe('regenerarConvite', () => {
    it('gera um novo código quando o usuário é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      const conviteRegenerado = { id: 3, codigoConvite: 'ABCDEFGH' };
      repositorio.alterarConvite.mockResolvedValue(conviteRegenerado);

      const resultado = await service.regenerarConvite({ id: 3 }, usuarioMestre);

      expect(repositorio.alterarConvite).toHaveBeenCalledWith({
        id: 3,
        codigoConvite: 'ABCDEFGH',
      });
      expect(resultado).toBe(conviteRegenerado);
    });

    it('lança UnauthorizedAccessException quando o usuário não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.regenerarConvite({ id: 3 }, usuarioNaoMestre)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(repositorio.alterarConvite).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.regenerarConvite({ id: 99 }, usuarioMestre)).rejects.toThrow(
        ResourceNotFoundException,
      );

      expect(repositorio.recuperarMembro).not.toHaveBeenCalled();
    });
  });

  describe('regenerarConviteEspectador (m8-02, independente do convite de jogador)', () => {
    it('gera um novo código de espectador quando o usuário é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      const conviteRegenerado = { id: 3, codigoConviteEspectador: 'ABCDEFGH' };
      repositorio.alterarConviteEspectador.mockResolvedValue(conviteRegenerado);

      const resultado = await service.regenerarConviteEspectador({ id: 3 }, usuarioMestre);

      expect(repositorio.alterarConviteEspectador).toHaveBeenCalledWith({
        id: 3,
        codigoConviteEspectador: 'ABCDEFGH',
      });
      expect(repositorio.alterarConvite).not.toHaveBeenCalled();
      expect(resultado).toBe(conviteRegenerado);
    });

    it('lança UnauthorizedAccessException quando o usuário não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.regenerarConviteEspectador({ id: 3 }, usuarioNaoMestre),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(repositorio.alterarConviteEspectador).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.regenerarConviteEspectador({ id: 99 }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('alterarPapelMembro (m8-02, JOGADOR ↔ ESPECTADOR pelo mestre)', () => {
    it('altera o papel do membro-alvo e emite campanha:membro-papel-alterado', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE }) // requisitante
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.JOGADOR }); // alvo
      const papelAlterado = {
        campanhaId: 3,
        usuarioId: usuarioNaoMestre.sub,
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      };
      repositorio.alterarPapelMembro.mockResolvedValue(papelAlterado);

      const resultado = await service.alterarPapelMembro(
        { id: 3, usuarioId: usuarioNaoMestre.sub, papel: TipoCampanhaMembroPapelEnum.ESPECTADOR },
        usuarioMestre,
      );

      expect(repositorio.alterarPapelMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioNaoMestre.sub,
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });
      expect(campanhaGateway.emitirPapelMembroAlterado).toHaveBeenCalledWith(papelAlterado);
      expect(resultado).toBe(papelAlterado);
    });

    it('lança BusinessException quando o mestre tenta alterar o próprio papel', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });

      await expect(
        service.alterarPapelMembro(
          { id: 3, usuarioId: usuarioMestre.sub, papel: TipoCampanhaMembroPapelEnum.ESPECTADOR },
          usuarioMestre,
        ),
      ).rejects.toThrow(BusinessException);

      expect(repositorio.alterarPapelMembro).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o requisitante não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.alterarPapelMembro(
          { id: 3, usuarioId: 99, papel: TipoCampanhaMembroPapelEnum.ESPECTADOR },
          usuarioNaoMestre,
        ),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(repositorio.alterarPapelMembro).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o membro-alvo não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE })
        .mockResolvedValueOnce(null);

      await expect(
        service.alterarPapelMembro(
          { id: 3, usuarioId: 99, papel: TipoCampanhaMembroPapelEnum.JOGADOR },
          usuarioMestre,
        ),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.alterarPapelMembro).not.toHaveBeenCalled();
    });
  });

  describe('listarMembros', () => {
    it('devolve os membros quando o usuário é membro da campanha', async () => {
      const membros = [
        {
          usuarioId: usuarioMestre.sub,
          nome: 'Matheus',
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
          fichas: [],
        },
      ];
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      repositorio.listarMembros.mockResolvedValue(membros);

      const resultado = await service.listarMembros({ campanhaId: 3 }, usuarioNaoMestre);

      expect(repositorio.listarMembros).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAtivoId: usuarioNaoMestre.sub,
        usuarioAtivoEhMestre: false,
      });
      expect(resultado).toEqual(membros);
    });

    it('lê a classe e as condições da ficha 5.0.0 pelo motor dela (m15-01)', async () => {
      const ficha = { id: 8, nome: 'Agente', acessoCompleto: false };
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, motor: TipoMotorEnum.V5 });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      const semVida = { ...agenteCinco, estado: { ...agenteCinco.estado, vidaAtual: 0 } };
      repositorio.listarMembros.mockResolvedValue([{
        usuarioId: 42,
        fichas: [{ ...ficha, classe: null, arquetipo: null, morrendo: false, dadosMotor: semVida }],
      }]);
      const [membro] = await service.listarMembros({ campanhaId: 3 }, usuarioNaoMestre);
      expect(membro.fichas).toEqual([{
        ...ficha,
        classe: 'COMBATENTE',
        arquetipo: 'GUERREIRO',
        morrendo: false,
        machucado: true,
        inconsciente: false,
      }]);
    });

    it('marca usuarioAtivoEhMestre quando quem pede é o mestre da campanha', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      repositorio.listarMembros.mockResolvedValue([]);

      await service.listarMembros({ campanhaId: 3 }, usuarioMestre);

      expect(repositorio.listarMembros).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioAtivoId: usuarioMestre.sub,
        usuarioAtivoEhMestre: true,
      });
    });

    it('lança UnauthorizedAccessException quando o usuário não é membro', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue(null);

      await expect(service.listarMembros({ campanhaId: 3 }, usuarioNaoMestre)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(repositorio.listarMembros).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.listarMembros({ campanhaId: 99 }, usuarioMestre)).rejects.toThrow(
        ResourceNotFoundException,
      );

      expect(repositorio.recuperarMembro).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o usuário é ESPECTADOR (m8-02)', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(service.listarMembros({ campanhaId: 3 }, usuarioNaoMestre)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(repositorio.listarMembros).not.toHaveBeenCalled();
    });
  });

  describe('removerMembro', () => {
    it('remove o membro quando o autor é o mestre e o alvo é outro membro', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE }) // validarMestre (autor)
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.JOGADOR }); // membro-alvo
      repositorio.removerMembro.mockResolvedValue(undefined);

      const resultado = await service.removerMembro(
        { id: 3, usuarioId: usuarioNaoMestre.sub },
        usuarioMestre,
      );

      expect(repositorio.removerMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioNaoMestre.sub,
      });
      expect(resultado).toEqual({ campanhaId: 3, usuarioId: usuarioNaoMestre.sub });
    });

    it('lança UnauthorizedAccessException quando o autor não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.removerMembro({ id: 3, usuarioId: 99 }, usuarioNaoMestre),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(repositorio.removerMembro).not.toHaveBeenCalled();
    });

    it('lança BusinessException quando o mestre tenta remover a si mesmo', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });

      await expect(
        service.removerMembro({ id: 3, usuarioId: usuarioMestre.sub }, usuarioMestre),
      ).rejects.toThrow(BusinessException);

      expect(repositorio.removerMembro).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o membro-alvo não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE }) // validarMestre (autor)
        .mockResolvedValueOnce(null); // membro-alvo inexistente

      await expect(
        service.removerMembro({ id: 3, usuarioId: 99 }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.removerMembro).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.removerMembro({ id: 99, usuarioId: 42 }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.recuperarMembro).not.toHaveBeenCalled();
    });
  });

  describe('transferirMestre', () => {
    it('troca os papéis: o alvo vira MESTRE e o mestre atual vira JOGADOR', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE }) // validarMestre (autor)
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.JOGADOR }); // alvo é jogador
      repositorio.transferirMestre.mockResolvedValue(undefined);

      const resultado = await service.transferirMestre(
        { id: 3, novoMestreUsuarioId: usuarioNaoMestre.sub },
        usuarioMestre,
      );

      expect(repositorio.transferirMestre).toHaveBeenCalledWith({
        campanhaId: 3,
        mestreAtualUsuarioId: usuarioMestre.sub,
        novoMestreUsuarioId: usuarioNaoMestre.sub,
      });
      expect(resultado).toEqual({
        campanhaId: 3,
        mestreAnteriorUsuarioId: usuarioMestre.sub,
        novoMestreUsuarioId: usuarioNaoMestre.sub,
      });
    });

    it('lança UnauthorizedAccessException quando o autor não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.transferirMestre({ id: 3, novoMestreUsuarioId: 99 }, usuarioNaoMestre),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(repositorio.transferirMestre).not.toHaveBeenCalled();
    });

    it('lança BusinessException quando o alvo é o próprio mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });

      await expect(
        service.transferirMestre(
          { id: 3, novoMestreUsuarioId: usuarioMestre.sub },
          usuarioMestre,
        ),
      ).rejects.toThrow(BusinessException);

      expect(repositorio.transferirMestre).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o alvo não é membro', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE }) // validarMestre (autor)
        .mockResolvedValueOnce(null); // alvo não é membro

      await expect(
        service.transferirMestre({ id: 3, novoMestreUsuarioId: 99 }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.transferirMestre).not.toHaveBeenCalled();
    });

    it('lança BusinessException quando o alvo é ESPECTADOR (m8-02 — precisa virar jogador antes)', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.MESTRE }) // validarMestre (autor)
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR }); // alvo é espectador

      await expect(
        service.transferirMestre({ id: 3, novoMestreUsuarioId: usuarioNaoMestre.sub }, usuarioMestre),
      ).rejects.toThrow(BusinessException);

      expect(repositorio.transferirMestre).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.transferirMestre({ id: 99, novoMestreUsuarioId: 42 }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(repositorio.recuperarMembro).not.toHaveBeenCalled();
    });
  });

  describe('alterarEstado', () => {
    it('altera o estado quando o usuário é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      repositorio.alterarEstado.mockResolvedValue({ id: 3, naBase: false });

      const resultado = await service.alterarEstado({ id: 3, naBase: false }, usuarioMestre);

      expect(repositorio.alterarEstado).toHaveBeenCalledWith({ id: 3, naBase: false });
      expect(resultado).toEqual({ id: 3, naBase: false });
    });

    it('lança UnauthorizedAccessException quando o usuário não é o mestre', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.alterarEstado({ id: 3, naBase: false }, usuarioNaoMestre),
      ).rejects.toThrow(UnauthorizedAccessException);
      expect(repositorio.alterarEstado).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a campanha não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.alterarEstado({ id: 99, naBase: false }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('validarAcessoInventario (gate Na Base / Em Missão)', () => {
    it('permite o mestre mesmo com naBase=false', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: false });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });

      await expect(
        service.validarAcessoInventario({ campanhaId: 3, usuarioId: usuarioMestre.sub }),
      ).resolves.not.toThrow();
    });

    it('bloqueia o jogador quando naBase=false', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: false });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.validarAcessoInventario({ campanhaId: 3, usuarioId: usuarioNaoMestre.sub }),
      ).rejects.toThrow(UnauthorizedAccessException);
    });

    it('permite o jogador quando naBase=true', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.validarAcessoInventario({ campanhaId: 3, usuarioId: usuarioNaoMestre.sub }),
      ).resolves.not.toThrow();
    });

    it('lança UnauthorizedAccessException quando não é membro', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue(null);

      await expect(
        service.validarAcessoInventario({ campanhaId: 3, usuarioId: 999 }),
      ).rejects.toThrow(UnauthorizedAccessException);
    });

    it('lança UnauthorizedAccessException quando é ESPECTADOR, mesmo com naBase=true (m8-02)', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });

      await expect(
        service.validarAcessoInventario({ campanhaId: 3, usuarioId: 999 }),
      ).rejects.toThrow(UnauthorizedAccessException);
    });
  });

  describe('validarLeituraInventario (m8-02, espectador nunca lê)', () => {
    it('lança UnauthorizedAccessException quando é ESPECTADOR', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });

      await expect(
        service.validarLeituraInventario({ campanhaId: 3, usuarioId: 999 }),
      ).rejects.toThrow(UnauthorizedAccessException);
    });

    it('permite o jogador', async () => {
      repositorio.recuperarPorId.mockResolvedValue(campanhaPersistida);
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });

      await expect(
        service.validarLeituraInventario({ campanhaId: 3, usuarioId: usuarioNaoMestre.sub }),
      ).resolves.not.toThrow();
    });
  });

  describe('listarInventario', () => {
    it('devolve os itens quando o acesso é permitido', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{ id: 'a1', nome: 'Kit Médico' }]);

      const resultado = await service.listarInventario({ campanhaId: 3 }, usuarioNaoMestre);

      expect(resultado).toEqual({ itens: [{ id: 'a1', nome: 'Kit Médico' }] });
    });

    it('permite ao jogador consultar os itens durante a missão', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: false });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{ id: 'a1', nome: 'Lanterna' }]);

      await expect(service.listarInventario({ campanhaId: 3 }, usuarioNaoMestre)).resolves.toEqual({
        itens: [{ id: 'a1', nome: 'Lanterna' }],
      });
    });
  });

  describe('adicionarItemInventario', () => {
    it('gera um id novo e acrescenta o item à lista existente', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{ id: 'existente', nome: 'Munição 9mm' }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.adicionarItemInventario(
        {
          campanhaId: 3,
          nome: 'Kit Médico Avançado',
          categoria: ItemCategoriaEnum.MEDICINAL,
          custo: 10,
          peso: 1,
          quantidade: 2,
        },
        usuarioNaoMestre,
      );

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [
          { id: 'existente', nome: 'Munição 9mm' },
          expect.objectContaining({ nome: 'Kit Médico Avançado', quantidade: 2 }),
        ],
      });
      const itemNovo = (repositorio.alterarInventario.mock.calls[0][0] as { itens: { id: string }[] }).itens[1];
      expect(typeof itemNovo.id).toBe('string');
      expect(itemNovo.id.length).toBeGreaterThan(0);
    });

    it.each([
      ItemCategoriaEnum.OPERACIONAL,
      ItemCategoriaEnum.MEDICINAL,
    ])('empilha item idêntico da categoria %s preservando o id existente', async (categoria) => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{
        id: 'item-existente',
        nome: 'Lanterna',
        categoria,
        custo: 50,
        peso: 0.5,
        quantidade: 2,
        descricao: 'Ilumina até alcance Curto',
      }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.adicionarItemInventario({
        campanhaId: 3,
        nome: 'Lanterna',
        categoria,
        custo: 50,
        peso: 0.5,
        quantidade: 1,
        descricao: 'Ilumina até alcance Curto',
      }, usuarioNaoMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [{
          id: 'item-existente',
          nome: 'Lanterna',
          categoria,
          custo: 50,
          peso: 0.5,
          quantidade: 3,
          descricao: 'Ilumina até alcance Curto',
        }],
      });
    });

    it('não empilha itens operacionais com campos descritivos diferentes', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{
        id: 'item-existente', nome: 'Lanterna', categoria: ItemCategoriaEnum.OPERACIONAL,
        custo: 50, peso: 0.5, quantidade: 1, descricao: 'Modelo comum',
      }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.adicionarItemInventario({
        campanhaId: 3, nome: 'Lanterna', categoria: ItemCategoriaEnum.OPERACIONAL,
        custo: 50, peso: 0.5, quantidade: 1, descricao: 'Modelo modificado',
      }, usuarioNaoMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [
          expect.objectContaining({
            id: 'item-existente', quantidade: 1, descricao: 'Modelo comum',
          }),
          expect.objectContaining({
            quantidade: 1, descricao: 'Modelo modificado',
          }),
        ],
      });
    });

    it('não empilha itens operacionais quando as modificações são diferentes', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{
        id: 'item-existente', nome: 'Lanterna', categoria: ItemCategoriaEnum.OPERACIONAL,
        custo: 50, peso: 0.5, quantidade: 1,
        modificacoes: [{ nome: 'Blindada', empilhamentos: 1 }],
      }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.adicionarItemInventario({
        campanhaId: 3, nome: 'Lanterna', categoria: ItemCategoriaEnum.OPERACIONAL,
        custo: 50, peso: 0.5, quantidade: 1,
        modificacoes: [{ nome: 'Blindada', empilhamentos: 2 }],
      }, usuarioNaoMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [
          expect.objectContaining({ id: 'item-existente', quantidade: 1 }),
          expect.objectContaining({ quantidade: 1, modificacoes: [{ nome: 'Blindada', empilhamentos: 2 }] }),
        ],
      });
    });

    it('empilha itens operacionais quando as modificações são estruturalmente iguais', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      const modificacoes = [{ nome: 'Blindada', empilhamentos: 1, descricao: 'Proteção reforçada' }];
      repositorio.recuperarInventario.mockResolvedValue([{
        id: 'item-existente', nome: 'Lanterna', categoria: ItemCategoriaEnum.OPERACIONAL,
        custo: 50, peso: 0.5, quantidade: 1, modificacoes,
      }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.adicionarItemInventario({
        campanhaId: 3, nome: 'Lanterna', categoria: ItemCategoriaEnum.OPERACIONAL,
        custo: 50, peso: 0.5, quantidade: 1, modificacoes,
      }, usuarioNaoMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [expect.objectContaining({ id: 'item-existente', quantidade: 2, modificacoes })],
      });
    });

    it('mantém itens de outras categorias em registros separados mesmo quando idênticos', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      repositorio.recuperarInventario.mockResolvedValue([{
        id: 'item-existente', nome: 'Pistola', categoria: ItemCategoriaEnum.ARMAS_DE_FOGO,
        custo: 1000, peso: 1, quantidade: 1, dano: '2D6',
      }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.adicionarItemInventario({
        campanhaId: 3, nome: 'Pistola', categoria: ItemCategoriaEnum.ARMAS_DE_FOGO,
        custo: 1000, peso: 1, quantidade: 1, dano: '2D6',
      }, usuarioNaoMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [
          expect.objectContaining({ id: 'item-existente', nome: 'Pistola', quantidade: 1 }),
          expect.objectContaining({ nome: 'Pistola', quantidade: 1 }),
        ],
      });
    });
  });

  describe('removerItemInventario', () => {
    it('remove o item da lista', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      repositorio.recuperarInventario.mockResolvedValue([
        { id: 'a1', nome: 'Kit Médico' },
        { id: 'a2', nome: 'Munição' },
      ]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [{ id: 'a2', nome: 'Munição' }] });

      const resultado = await service.removerItemInventario({ campanhaId: 3, itemId: 'a1' }, usuarioMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [{ id: 'a2', nome: 'Munição' }],
      });
      expect(resultado).toEqual({ itens: [{ id: 'a2', nome: 'Munição' }] });
    });

    it('lança ResourceNotFoundException quando o item não existe', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      repositorio.recuperarInventario.mockResolvedValue([]);

      await expect(
        service.removerItemInventario({ campanhaId: 3, itemId: 'inexistente' }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);
      expect(repositorio.alterarInventario).not.toHaveBeenCalled();
    });
  });

  describe('ajustarQuantidadeItemInventario', () => {
    it('soma o delta à quantidade existente', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      repositorio.recuperarInventario.mockResolvedValue([{ id: 'a1', nome: 'Munição', quantidade: 5 }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [{ id: 'a1', nome: 'Munição', quantidade: 6 }] });

      await service.ajustarQuantidadeItemInventario({ campanhaId: 3, itemId: 'a1', delta: 1 }, usuarioMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [{ id: 'a1', nome: 'Munição', quantidade: 6 }],
      });
    });

    it('remove o item quando a quantidade chega a zero ou menos', async () => {
      repositorio.recuperarPorId.mockResolvedValue({ ...campanhaPersistida, naBase: true });
      repositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      repositorio.recuperarInventario.mockResolvedValue([{ id: 'a1', nome: 'Munição', quantidade: 1 }]);
      repositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.ajustarQuantidadeItemInventario({ campanhaId: 3, itemId: 'a1', delta: -1 }, usuarioMestre);

      expect(repositorio.alterarInventario).toHaveBeenCalledWith({ campanhaId: 3, itens: [] });
    });
  });

  // O pedido sem os campos é recusado antes de qualquer leitura ou gravação (P-164, P-169).
  it.each([
    ['criarCampanha', () => service.criarCampanha({} as never, { sub: 7 } as never)],
    ['entrarCampanha', () => service.entrarCampanha({} as never, { sub: 7 } as never)],
    ['alterarPapelMembro', () => service.alterarPapelMembro({ id: 1, usuarioId: 2 } as never, { sub: 7 } as never)],
    ['alterarCampanha', () => service.alterarCampanha({ id: 1 } as never, { sub: 7 } as never)],
    ['alterarEstado', () => service.alterarEstado({ id: 1 } as never, { sub: 7 } as never)],
    ['transferirMestre', () => service.transferirMestre({ id: 1 } as never, { sub: 7 } as never)],
    ['adicionarItemInventario', () => service.adicionarItemInventario({ campanhaId: 1 } as never, { sub: 7 } as never)],
    ['alterarItemInventario', () => service.alterarItemInventario({ campanhaId: 1, itemId: 'a' } as never, { sub: 7 } as never)],
    ['ajustarQuantidadeItemInventario', () => service.ajustarQuantidadeItemInventario({ campanhaId: 1, itemId: 'a' } as never, { sub: 7 } as never)],
  ])('recusa %s sem os campos', async (_metodo, chamar) => {
    await expect(chamar()).rejects.toMatchObject({ response: { mensagem: 'Dados inválidos' } });
  });
});
