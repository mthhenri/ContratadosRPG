import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type {
  EncontroCombatenteLinhaDto,
  EncontroLinhaDto,
} from '@contratados-rpg/shared/dtos/encontro';
import {
  CadenciaEnum,
  CenaStatusEnum,
  EncontroStatusEnum,
  FormacaoBonusEnum,
  ItemCategoriaEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDanoEnum,
  TipoFichaEnum,
  TipoMotorEnum,
  TipoUsuarioEnum,
} from '@contratados-rpg/shared/enums';
import { BusinessException, UnauthorizedAccessException } from '../../../core/exceptions';
import { StorageFolderEnum, type StorageProvider } from '../../../core/storage';
import type { CampanhaGateway } from '../../../core/gateway/campanha.gateway';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import type { CampanhaRepository } from '../../campanha/repositories/campanha.repository';
import type { FichaService } from '../../ficha/services/ficha.service';
import type { EncontroRepository } from '../repositories/encontro.repository';
import { EncontroService } from './encontro.service';
import type { EncontroV5Service } from './encontro-v5.service';

interface EncontroRepositorioDublado {
  recuperarPorId: ReturnType<typeof vi.fn>;
  recuperarAbertoDaCenaAtiva: ReturnType<typeof vi.fn>;
  listarAbertosPorCampanha: ReturnType<typeof vi.fn>;
  listarPorCampanha: ReturnType<typeof vi.fn>;
  listarCombatentes: ReturnType<typeof vi.fn>;
  recuperarCombatentePorId: ReturnType<typeof vi.fn>;
  recuperarMaiorOrdem: ReturnType<typeof vi.fn>;
  adicionarCombatente: ReturnType<typeof vi.fn>;
  removerCombatente: ReturnType<typeof vi.fn>;
  alterarIniciativa: ReturnType<typeof vi.fn>;
  alterarFormulaIniciativa: ReturnType<typeof vi.fn>;
  alterarIdentidadeAvulso: ReturnType<typeof vi.fn>;
  listarEventos: ReturnType<typeof vi.fn>;
}

const mestre: JwtPayload = {
  sub: 1,
  login: 'mestre',
  tipo: TipoUsuarioEnum.NORMAL,
  tokenVersao: 1,
};
const jogador: JwtPayload = {
  sub: 2,
  login: 'jogador',
  tipo: TipoUsuarioEnum.NORMAL,
  tokenVersao: 1,
};

function criarEncontroLinha(overrides: Partial<EncontroLinhaDto> = {}): EncontroLinhaDto {
  return {
    id: 50,
    campanhaId: 5,
    cenaId: 900,
    cenaStatus: CenaStatusEnum.ATIVA,
    nome: 'Operação Cinza-Pálido',
    status: EncontroStatusEnum.MONTAGEM,
    rodadaAtual: 0,
    turnoIndice: 0,
    ...overrides,
  };
}

function criarCombatenteLinha(
  overrides: Partial<EncontroCombatenteLinhaDto> = {},
): EncontroCombatenteLinhaDto {
  return {
    id: 100,
    encontroId: 50,
    fichaId: null,
    nomeAvulso: 'Sujeito Contido',
    iniciativa: null,
    cadencia: CadenciaEnum.SINGULAR,
    ordem: 1,
    vidaMaximaAvulso: 16,
    vidaAtualAvulso: 9,
    condicoes: [],
    iniciativaFormulaCustom: null,
    fichaNome: null,
    fichaCor: null,
    fichaImagemUrl: null,
    fichaImagemFoco: null,
    tipoFicha: null,
    fichaDados: null,
    fichaOculta: null,
    fichaDonoNome: null,
    corAvulso: '#4a9d6b',
    imagemUrlAvulso: null,
    ...overrides,
  };
}

describe('EncontroService', () => {
  let encontroRepositorio: EncontroRepositorioDublado;
  let campanhaRepositorio: { recuperarMembro: ReturnType<typeof vi.fn> };
  let fichaService: {
    recuperarFicha: ReturnType<typeof vi.fn>;
    listarFichas: ReturnType<typeof vi.fn>;
    listarFichasParaAlvo: ReturnType<typeof vi.fn>;
  };
  let campanhaGateway: { emitirEncontroAlterado: ReturnType<typeof vi.fn> };
  let storageProvider: {
    saveImage: ReturnType<typeof vi.fn>;
    deleteImage: ReturnType<typeof vi.fn>;
    readText: ReturnType<typeof vi.fn>;
    saveText: ReturnType<typeof vi.fn>;
  };
  let service: EncontroService;

  beforeEach(() => {
    encontroRepositorio = {
      recuperarPorId: vi.fn(),
      recuperarAbertoDaCenaAtiva: vi.fn().mockResolvedValue(null),
      listarAbertosPorCampanha: vi.fn().mockResolvedValue([]),
      listarPorCampanha: vi.fn(),
      listarCombatentes: vi.fn().mockResolvedValue([]),
      recuperarCombatentePorId: vi.fn(),
      recuperarMaiorOrdem: vi.fn().mockResolvedValue(0),
      adicionarCombatente: vi.fn(),
      removerCombatente: vi.fn(),
      alterarIniciativa: vi.fn(),
      alterarFormulaIniciativa: vi.fn(),
      alterarIdentidadeAvulso: vi.fn(),
      listarEventos: vi.fn().mockResolvedValue([]),
    };
    campanhaRepositorio = {
      recuperarMembro: vi.fn().mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE }),
    };
    fichaService = {
      recuperarFicha: vi.fn(),
      listarFichas: vi.fn().mockResolvedValue([]),
      listarFichasParaAlvo: vi.fn().mockResolvedValue([]),
    };
    campanhaGateway = { emitirEncontroAlterado: vi.fn() };
    storageProvider = {
      saveImage: vi.fn(),
      deleteImage: vi.fn(),
      readText: vi.fn(),
      saveText: vi.fn(),
    };
    service = new EncontroService(
      encontroRepositorio as unknown as EncontroRepository,
      campanhaRepositorio as unknown as CampanhaRepository,
      fichaService as unknown as FichaService,
      campanhaGateway as unknown as CampanhaGateway,
      storageProvider as unknown as StorageProvider,
      {} as EncontroV5Service,
    );
  });

  describe('trava anti-vazamento de cena planejada (m7-22)', () => {
    /** Papel por usuário — o gateway pergunta o recorte de cada socket com o próprio usuário. */
    function papelPorUsuario(usuario: { usuarioId: number }): { papel: TipoCampanhaMembroPapelEnum } {
      return {
        papel:
          usuario.usuarioId === mestre.sub
            ? TipoCampanhaMembroPapelEnum.MESTRE
            : TipoCampanhaMembroPapelEnum.JOGADOR,
      };
    }

    beforeEach(() => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(
        criarEncontroLinha({ cenaStatus: CenaStatusEnum.PLANEJADA }),
      );
      (
        campanhaRepositorio.recuperarMembro as Mock<(dto: { usuarioId: number }) => Promise<unknown>>
      ).mockImplementation((dto) => Promise.resolve(papelPorUsuario(dto)));
    });

    it('mestre adiciona combatente a encontro de cena planejada — o broadcast recusa o recorte do jogador', async () => {
      await service.adicionarCombatente(
        {
          encontroId: 50,
          fichaId: null,
          nomeAvulso: 'Sentinela',
          vidaMaximaAvulso: 10,
          cadencia: null,
          corAvulso: '#4a9d6b',
        },
        mestre,
      );

      expect(campanhaGateway.emitirEncontroAlterado).toHaveBeenCalledTimes(1);
      const montarParaUsuario = campanhaGateway.emitirEncontroAlterado.mock.calls[0][1] as (
        usuario: JwtPayload,
      ) => Promise<unknown>;
      // O gateway descarta o socket cujo recorte estoura: nada chega ao jogador conectado.
      await expect(montarParaUsuario(jogador)).rejects.toThrow(UnauthorizedAccessException);
      await expect(montarParaUsuario(mestre)).resolves.toMatchObject({ id: 50 });
    });

    it('GET do encontro de cena planejada recusa o jogador (403, não payload vazio) e atende o mestre', async () => {
      await expect(service.recuperarEncontro({ id: 50 }, jogador)).rejects.toThrow(
        UnauthorizedAccessException,
      );
      await expect(service.recuperarEncontro({ id: 50 }, mestre)).resolves.toMatchObject({ id: 50 });
      expect(fichaService.listarFichas).not.toHaveBeenCalled();
    });

    it('cena aberta libera o jogador — o mesmo encontro, já em cena ATIVA, chega a ele', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(
        criarEncontroLinha({ cenaStatus: CenaStatusEnum.ATIVA }),
      );

      await expect(service.recuperarEncontro({ id: 50 }, jogador)).resolves.toMatchObject({ id: 50 });
    });

    it('jogador não atribui iniciativa em encontro de cena planejada, nem da própria ficha', async () => {
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(
        criarCombatenteLinha({ fichaId: 20, nomeAvulso: null, vidaMaximaAvulso: null, vidaAtualAvulso: null }),
      );

      await expect(service.atribuirIniciativa({ id: 100, iniciativa: 15 }, jogador)).rejects.toThrow(
        UnauthorizedAccessException,
      );
      expect(encontroRepositorio.alterarIniciativa).not.toHaveBeenCalled();
    });

    it('listagem omite encontros de cena planejada para quem não é mestre', async () => {
      encontroRepositorio.listarPorCampanha.mockResolvedValue([]);

      await service.listarPorCampanha({ campanhaId: 5 }, jogador);
      await service.listarPorCampanha({ campanhaId: 5 }, mestre);

      expect(encontroRepositorio.listarPorCampanha).toHaveBeenNthCalledWith(1, {
        campanhaId: 5,
        incluirCenaPlanejada: false,
        incluirCenaEncerrada: false,
        usuarioId: jogador.sub,
        omitirAgentesOcultosDeTerceiro: true,
      });
      expect(encontroRepositorio.listarPorCampanha).toHaveBeenNthCalledWith(2, {
        campanhaId: 5,
        incluirCenaPlanejada: true,
        incluirCenaEncerrada: true,
        usuarioId: mestre.sub,
        omitirAgentesOcultosDeTerceiro: false,
      });
    });
  });

  describe('encontro legado de cena encerrada (jogador-acesso-somente-cena-atual)', () => {
    beforeEach(() => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(
        criarEncontroLinha({ cenaStatus: CenaStatusEnum.ENCERRADA, status: EncontroStatusEnum.ENCERRADO }),
      );
    });

    it('GET do encontro recusa o jogador (403) e atende o mestre', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      await expect(service.recuperarEncontro({ id: 50 }, jogador)).rejects.toThrow(
        UnauthorizedAccessException,
      );
      // Recusado antes de montar: nem o log do combate encerrado é lido.
      expect(encontroRepositorio.listarEventos).not.toHaveBeenCalled();
      expect(fichaService.listarFichas).not.toHaveBeenCalled();

      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
      await expect(service.recuperarEncontro({ id: 50 }, mestre)).resolves.toMatchObject({ id: 50 });
    });

    it('o espectador mantém a leitura do histórico (política da m7-22, spec própria)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      await expect(service.recuperarEncontro({ id: 50 }, jogador)).resolves.toMatchObject({ id: 50 });
    });

    it('broadcast do encerramento não entrega o estado encerrado ao jogador', async () => {
      (
        campanhaRepositorio.recuperarMembro as Mock<(dto: { usuarioId: number }) => Promise<unknown>>
      ).mockImplementation((dto) =>
        Promise.resolve({
          papel:
            dto.usuarioId === mestre.sub
              ? TipoCampanhaMembroPapelEnum.MESTRE
              : TipoCampanhaMembroPapelEnum.JOGADOR,
        }),
      );

      await service.emitirEncontroAlterado({ id: 50 });

      const montarParaUsuario = campanhaGateway.emitirEncontroAlterado.mock.calls[0][1] as (
        usuario: JwtPayload,
      ) => Promise<unknown>;
      await expect(montarParaUsuario(jogador)).rejects.toThrow(UnauthorizedAccessException);
      await expect(montarParaUsuario(mestre)).resolves.toMatchObject({ id: 50 });
    });

    it('listagem do jogador omite os encontros de cenas encerradas; a do espectador não', async () => {
      encontroRepositorio.listarPorCampanha.mockResolvedValue([]);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      await service.listarPorCampanha({ campanhaId: 5 }, jogador);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR });
      await service.listarPorCampanha({ campanhaId: 5 }, jogador);

      expect(encontroRepositorio.listarPorCampanha).toHaveBeenNthCalledWith(1, {
        campanhaId: 5,
        incluirCenaPlanejada: false,
        incluirCenaEncerrada: false,
        usuarioId: jogador.sub,
        omitirAgentesOcultosDeTerceiro: true,
      });
      expect(encontroRepositorio.listarPorCampanha).toHaveBeenNthCalledWith(2, {
        campanhaId: 5,
        incluirCenaPlanejada: false,
        incluirCenaEncerrada: true,
        usuarioId: jogador.sub,
        omitirAgentesOcultosDeTerceiro: true,
      });
    });
  });

  describe('emitirEncontroAlterado (usado pela CenaService depois do commit)', () => {
    it('transmite o estado corrente na sala da campanha', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());

      await service.emitirEncontroAlterado({ id: 50 });

      expect(campanhaGateway.emitirEncontroAlterado).toHaveBeenCalledWith(5, expect.any(Function));
    });
  });

  describe('adicionarCombatente', () => {
    beforeEach(() => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
    });

    it('criatura entra com a Cadência do próprio documento', async () => {
      fichaService.recuperarFicha.mockResolvedValue({
        id: 10,
        campanhaId: 5,
        dados: { cadencia: CadenciaEnum.DUPLA },
      });

      await service.adicionarCombatente(
        { encontroId: 50, fichaId: 10, nomeAvulso: null, vidaMaximaAvulso: null, cadencia: null },
        mestre,
      );

      expect(encontroRepositorio.adicionarCombatente).toHaveBeenCalledWith(
        expect.objectContaining({ fichaId: 10, cadencia: CadenciaEnum.DUPLA, ordem: 1 }),
      );
    });

    it('agente entra como SINGULAR — Cadência é conceito de criatura', async () => {
      fichaService.recuperarFicha.mockResolvedValue({
        id: 11,
        campanhaId: 5,
        dados: { classe: 'COMBATENTE' },
      });

      await service.adicionarCombatente(
        { encontroId: 50, fichaId: 11, nomeAvulso: null, vidaMaximaAvulso: null, cadencia: null },
        mestre,
      );

      expect(encontroRepositorio.adicionarCombatente).toHaveBeenCalledWith(
        expect.objectContaining({ fichaId: 11, cadencia: CadenciaEnum.SINGULAR }),
      );
    });

    it('recusa ficha de outra campanha', async () => {
      fichaService.recuperarFicha.mockResolvedValue({ id: 12, campanhaId: 99, dados: {} });

      await expect(
        service.adicionarCombatente(
          { encontroId: 50, fichaId: 12, nomeAvulso: null, vidaMaximaAvulso: null, cadencia: null },
          mestre,
        ),
      ).rejects.toThrow(BusinessException);
      expect(encontroRepositorio.adicionarCombatente).not.toHaveBeenCalled();
    });

    it('avulso nasce com a vida cheia e a cor obrigatória escolhida', async () => {
      await service.adicionarCombatente(
        {
          encontroId: 50,
          fichaId: null,
          nomeAvulso: 'Sujeito Contido',
          vidaMaximaAvulso: 16,
          cadencia: CadenciaEnum.SINGULAR,
          corAvulso: '#d9a441',
        },
        mestre,
      );

      expect(encontroRepositorio.adicionarCombatente).toHaveBeenCalledWith(
        expect.objectContaining({
          fichaId: null,
          nomeAvulso: 'Sujeito Contido',
          vidaMaximaAvulso: 16,
          vidaAtualAvulso: 16,
          corAvulso: '#d9a441',
        }),
      );
    });

    it('recusa avulso sem cor', async () => {
      await expect(
        service.adicionarCombatente(
          {
            encontroId: 50,
            fichaId: null,
            nomeAvulso: 'Sem identidade',
            vidaMaximaAvulso: 10,
            cadencia: CadenciaEnum.SINGULAR,
            corAvulso: null,
          },
          mestre,
        ),
      ).rejects.toThrow(BusinessException);
      expect(encontroRepositorio.adicionarCombatente).not.toHaveBeenCalled();
    });

    it('preserva a quantidade declarada de turnos do avulso Frenético', async () => {
      await service.adicionarCombatente(
        {
          encontroId: 50,
          fichaId: null,
          nomeAvulso: 'Sujeito Frenético',
          vidaMaximaAvulso: 20,
          cadencia: CadenciaEnum.FRENETICA,
          turnosPorRodada: 6,
          corAvulso: '#d53030',
        },
        mestre,
      );

      expect(encontroRepositorio.adicionarCombatente).toHaveBeenCalledWith(
        expect.objectContaining({ cadencia: CadenciaEnum.FRENETICA, turnosPorRodada: 6 }),
      );
    });

    it('avulso sem nome ou sem vida é recusado', async () => {
      await expect(
        service.adicionarCombatente(
          { encontroId: 50, fichaId: null, nomeAvulso: '', vidaMaximaAvulso: 10, cadencia: null },
          mestre,
        ),
      ).rejects.toThrow(BusinessException);
    });

    it('encontro encerrado não aceita combatente novo', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(
        criarEncontroLinha({ status: EncontroStatusEnum.ENCERRADO }),
      );

      await expect(
        service.adicionarCombatente(
          { encontroId: 50, fichaId: null, nomeAvulso: 'X', vidaMaximaAvulso: 5, cadencia: null },
          mestre,
        ),
      ).rejects.toThrow(BusinessException);
    });
  });

  describe('identidade do avulso', () => {
    beforeEach(() => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(criarCombatenteLinha());
    });

    it('altera a cor somente para combatente avulso', async () => {
      await service.alterarIdentidadeAvulso({ id: 100, cor: '#4c8dd0' }, mestre);

      expect(encontroRepositorio.alterarIdentidadeAvulso).toHaveBeenCalledWith({
        id: 100,
        corAvulso: '#4c8dd0',
        imagemUrlAvulso: null,
      });
    });

    it('substitui a imagem e exclui o arquivo anterior', async () => {
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(
        criarCombatenteLinha({ imagemUrlAvulso: '/uploads/anterior.webp' }),
      );
      storageProvider.saveImage.mockResolvedValue({ caminho: '/uploads/nova.png' });

      await service.alterarImagemAvulso(
        {
          id: 100,
          arquivo: { conteudo: new Uint8Array([1]), mimetype: 'image/png', tamanho: 1 },
        },
        mestre,
      );

      expect(storageProvider.saveImage).toHaveBeenCalledWith(
        expect.objectContaining({ pasta: StorageFolderEnum.AGENTES }),
      );
      expect(storageProvider.deleteImage).toHaveBeenCalledWith({
        caminho: '/uploads/anterior.webp',
      });
      expect(encontroRepositorio.alterarIdentidadeAvulso).toHaveBeenCalledWith({
        id: 100,
        corAvulso: '#4a9d6b',
        imagemUrlAvulso: '/uploads/nova.png',
      });
    });

    it('recusa com "Envie um arquivo de imagem" quando o upload chegou sem arquivo', async () => {
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(criarCombatenteLinha());

      await expect(
        service.alterarImagemAvulso(
          { id: 100, arquivo: { conteudo: new Uint8Array(), mimetype: '', tamanho: 0 } },
          mestre,
        ),
      ).rejects.toMatchObject({ response: { mensagem: 'Envie um arquivo de imagem' } });

      expect(storageProvider.saveImage).not.toHaveBeenCalled();
      expect(encontroRepositorio.alterarIdentidadeAvulso).not.toHaveBeenCalled();
    });

    it('remove a imagem do avulso e limpa o armazenamento', async () => {
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(
        criarCombatenteLinha({ imagemUrlAvulso: '/uploads/anterior.webp' }),
      );

      await service.excluirImagemAvulso({ id: 100 }, mestre);

      expect(storageProvider.deleteImage).toHaveBeenCalledWith({
        caminho: '/uploads/anterior.webp',
      });
      expect(encontroRepositorio.alterarIdentidadeAvulso).toHaveBeenCalledWith({
        id: 100,
        corAvulso: '#4a9d6b',
        imagemUrlAvulso: null,
      });
    });
  });

  describe('atribuirIniciativa', () => {
    beforeEach(() => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
    });

    it('mestre atribui a iniciativa de qualquer combatente', async () => {
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(criarCombatenteLinha());

      await service.atribuirIniciativa({ id: 100, iniciativa: 18 }, mestre);

      expect(encontroRepositorio.alterarIniciativa).toHaveBeenCalledWith({
        id: 100,
        iniciativa: 18,
      });
    });

    it('jogador atribui a do próprio combatente, validando pela permissão da ficha', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(
        criarCombatenteLinha({ fichaId: 20, nomeAvulso: null, vidaMaximaAvulso: null, vidaAtualAvulso: null }),
      );
      fichaService.recuperarFicha.mockResolvedValue({ id: 20, campanhaId: 5, dados: {} });

      await service.atribuirIniciativa({ id: 100, iniciativa: 15 }, jogador);

      expect(fichaService.recuperarFicha).toHaveBeenCalledWith({ id: 20 }, jogador);
      expect(encontroRepositorio.alterarIniciativa).toHaveBeenCalled();
    });

    it('jogador não atribui iniciativa de combatente avulso', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(criarCombatenteLinha());

      await expect(service.atribuirIniciativa({ id: 100, iniciativa: 12 }, jogador)).rejects.toThrow(
        UnauthorizedAccessException,
      );
      expect(encontroRepositorio.alterarIniciativa).not.toHaveBeenCalled();
    });
  });

  describe('alterarFormulaIniciativa', () => {
    beforeEach(() => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(criarCombatenteLinha());
    });

    it('mestre grava a expressão customizada de um combatente qualquer', async () => {
      await service.alterarFormulaIniciativa({ id: 100, formula: '3D6+2' }, mestre);

      expect(encontroRepositorio.alterarFormulaIniciativa).toHaveBeenCalledWith({
        id: 100,
        formula: '3D6+2',
      });
    });

    it('formula null remove a customização', async () => {
      await service.alterarFormulaIniciativa({ id: 100, formula: null }, mestre);

      expect(encontroRepositorio.alterarFormulaIniciativa).toHaveBeenCalledWith({
        id: 100,
        formula: null,
      });
    });

    it('texto em branco é tratado como remoção', async () => {
      await service.alterarFormulaIniciativa({ id: 100, formula: '   ' }, mestre);

      expect(encontroRepositorio.alterarFormulaIniciativa).toHaveBeenCalledWith({
        id: 100,
        formula: null,
      });
    });

    it('recusa uma expressão sintaticamente inválida, sem persistir', async () => {
      await expect(
        service.alterarFormulaIniciativa({ id: 100, formula: '3D' }, mestre),
      ).rejects.toThrow(BusinessException);
      expect(encontroRepositorio.alterarFormulaIniciativa).not.toHaveBeenCalled();
    });

    it('jogador não altera a fórmula de iniciativa — nem a do próprio combatente', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      encontroRepositorio.recuperarCombatentePorId.mockResolvedValue(
        criarCombatenteLinha({ fichaId: 20, nomeAvulso: null, vidaMaximaAvulso: null, vidaAtualAvulso: null }),
      );

      await expect(
        service.alterarFormulaIniciativa({ id: 100, formula: '3D6+2' }, jogador),
      ).rejects.toThrow(UnauthorizedAccessException);
      expect(encontroRepositorio.alterarFormulaIniciativa).not.toHaveBeenCalled();
    });

    it('encontro encerrado não aceita a customização', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(
        criarEncontroLinha({ status: EncontroStatusEnum.ENCERRADO }),
      );

      await expect(
        service.alterarFormulaIniciativa({ id: 100, formula: '3D6+2' }, mestre),
      ).rejects.toThrow(BusinessException);
      expect(encontroRepositorio.alterarFormulaIniciativa).not.toHaveBeenCalled();
    });
  });

  describe('rolarIniciativasFaltantes', () => {
    it('preenche só quem está sem iniciativa, sem sobrescrever o que o jogador já rolou', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({ id: 100, iniciativa: null }),
        criarCombatenteLinha({ id: 101, iniciativa: 24 }),
      ]);

      await service.rolarIniciativasFaltantes(
        { encontroId: 50, iniciativaPorCombatente: { 100: 18, 101: 3 } },
        mestre,
      );

      expect(encontroRepositorio.alterarIniciativa).toHaveBeenCalledTimes(1);
      expect(encontroRepositorio.alterarIniciativa).toHaveBeenCalledWith({
        id: 100,
        iniciativa: 18,
      });
    });
  });

  describe('montagem do estado', () => {
    it('ordena e intercala a Cadência pelo motor puro, ignorando quem ainda não rolou', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({ id: 1, iniciativa: 18, cadencia: CadenciaEnum.DUPLA }),
        criarCombatenteLinha({ id: 2, iniciativa: 17 }),
        criarCombatenteLinha({ id: 3, iniciativa: 3 }),
        criarCombatenteLinha({ id: 4, iniciativa: null }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      // Exemplo canônico do guia: Criatura [18] → Agente A [17] → Criatura (2º) → Agente B [3].
      expect(estado.ordemRodada).toEqual([
        { combatenteId: 1, ocorrencia: 1 },
        { combatenteId: 2, ocorrencia: 1 },
        { combatenteId: 1, ocorrencia: 2 },
        { combatenteId: 3, ocorrencia: 1 },
      ]);
      expect(estado.combatentes).toHaveLength(4);
    });

    it('combatente avulso usa a vida do próprio encontro e não expõe defesas', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([criarCombatenteLinha()]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      expect(estado.combatentes[0]).toMatchObject({
        nome: 'Sujeito Contido',
        vidaAtual: 9,
        vidaMaxima: 16,
        energiaAtual: null,
        defesa: null,
        esquiva: null,
        resistencias: null,
      });
    });

    it('Maestria de Vigor chega às resistências do agente no Encontro', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          fichaId: 40,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'K. Amaral',
          tipoFicha: TipoFichaEnum.JOGADOR,
          fichaDados: {
            maestria: 'vigor',
            atributos: { vigor: 6, destreza: 2 },
            estado: { vidaAtual: 20, vidaMaxima: 20, energiaAtual: 10, energiaMaxima: 10 },
            habilidades: [],
            inventario: {
              itens: [{
                nome: 'Colete de Kevlar',
                categoria: ItemCategoriaEnum.PROTECOES,
                custo: 400,
                peso: 2,
                quantidade: 1,
                guardada: false,
                equipado: true,
                modificacoes: [],
              }],
              amplificadores: [],
            },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      expect(estado.combatentes[0].resistencias).toEqual({
        [TipoDanoEnum.FISICO]: 11,
        [TipoDanoEnum.BALISTICO]: 9,
        [TipoDanoEnum.EXPLOSAO]: 0,
        [TipoDanoEnum.QUIMICO]: 0,
        [TipoDanoEnum.GERAL]: 0,
      });
    });

    it('resistência a dano por tipo (m7-17): soma as linhas da criatura, repetidas incluídas', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          fichaId: 30,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'SCP-1471-A',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 40,
            vidaMaxima: 52,
            defesa: 17,
            atributos: { destreza: 4 },
            resistencias: [
              { tipo: 'FISICO', subtipo: null, valor: 10 },
              { tipo: 'FISICO', subtipo: 'Cortante', valor: 5 },
              { tipo: 'GERAL', subtipo: null, valor: 3 },
            ],
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      expect(estado.combatentes[0].resistencias).toEqual({ FISICO: 15, GERAL: 3 });
    });

    it('m7-18: dado extra de Iniciativa soma amplificador Atento + Formação da Origem pro agente, 0 pra quem não tem', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          id: 1,
          fichaId: 40,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'K. Amaral',
          tipoFicha: TipoFichaEnum.JOGADOR,
          fichaDados: {
            estado: { vidaAtual: 20, vidaMaxima: 20, energiaAtual: 10, energiaMaxima: 10 },
            atributos: { destreza: 4 },
            inventario: { itens: [], amplificadores: [{ nome: 'Atento', empilhamentos: 2 }] },
            identidade: {
              origem: {
                formacao: [
                  {
                    bonus: FormacaoBonusEnum.PERICIA_DADO_INICIATIVA,
                    parametro: null,
                    texto: 'Reflexos treinados',
                  },
                ],
              },
            },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
        criarCombatenteLinha({ id: 2 }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      // Atento (2 empilhamentos = 2 compras = +2) + Formação (1 entrada = +1) = 3.
      expect(estado.combatentes.find((combatente) => combatente.id === 1)?.dadoExtraIniciativa).toBe(3);
      expect(estado.combatentes.find((combatente) => combatente.id === 2)?.dadoExtraIniciativa).toBe(0);
    });

    it('m7-19: a expressão customizada de Iniciativa chega intacta no resumo do combatente', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({ id: 1, iniciativaFormulaCustom: '3D6+2' }),
        criarCombatenteLinha({ id: 2 }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      expect(
        estado.combatentes.find((combatente) => combatente.id === 1)?.iniciativaFormulaCustom,
      ).toBe('3D6+2');
      expect(
        estado.combatentes.find((combatente) => combatente.id === 2)?.iniciativaFormulaCustom,
      ).toBeNull();
    });

    it('criatura expõe só Defesa — sem Esquiva, Bloqueio ou Contra-Ataque', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          id: 200,
          fichaId: 30,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'SCP-1471-A',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 40,
            vidaMaxima: 52,
            defesa: 17,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, mestre);

      expect(estado.combatentes[0]).toMatchObject({
        nome: 'SCP-1471-A',
        vidaAtual: 40,
        vidaMaxima: 52,
        defesa: 17,
        esquiva: null,
        bloqueio: null,
        contraAtaque: null,
        energiaAtual: null,
      });
    });

    it('jogador só lê por inteiro a ficha que ele já podia abrir fora do encontro', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      // O jogador enxerga a própria ficha (40); a criatura (30) o mestre ainda não revelou.
      fichaService.listarFichas.mockResolvedValue([{ id: 40 }]);
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          id: 200,
          iniciativa: 21,
          fichaId: 30,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'SCP-1471-A',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 40,
            vidaMaxima: 52,
            defesa: 17,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
        criarCombatenteLinha({
          id: 201,
          iniciativa: 14,
          fichaId: 40,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'K. Amaral',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 31,
            vidaMaxima: 31,
            defesa: 14,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, jogador);

      const [criatura, propria] = estado.combatentes;
      expect(criatura).toMatchObject({
        nome: 'SCP-1471-A',
        iniciativa: 21,
        revelado: false,
        vidaAtual: 0,
        vidaMaxima: 0,
        defesa: null,
      });
      expect(propria).toMatchObject({ revelado: true, vidaAtual: 31, defesa: 14 });
      // A ordem da rodada é calculada **antes** do recorte: esconder a Vida não pode mudar de
      // quem é a vez.
      expect(estado.ordemRodada.map((slot) => slot.combatenteId)).toEqual([200, 201]);
    });

    it('jogador não-membro não lê o encontro', async () => {
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(service.recuperarEncontro({ id: 50 }, jogador)).rejects.toThrow(
        UnauthorizedAccessException,
      );
    });

    it('espectador lê o encontro sem estourar exceção — nunca chama FichaService.listarFichas (m8-05, decisão de produto #4)', async () => {
      const espectador: JwtPayload = {
        sub: 3,
        login: 'olheiro',
        tipo: TipoUsuarioEnum.NORMAL,
        tokenVersao: 1,
      };
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });
      encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          id: 200,
          iniciativa: 21,
          fichaId: 30,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'SCP-1471-A',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 40,
            vidaMaxima: 52,
            defesa: 17,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const estado = await service.recuperarEncontro({ id: 50 }, espectador);

      expect(fichaService.listarFichas).not.toHaveBeenCalled();
      expect(estado.combatentes[0]).toMatchObject({
        revelado: false,
        vidaAtual: 0,
        vidaMaxima: 0,
        defesa: null,
      });
    });
  });

  describe('recuperarEncontroAtivoParaEspectador (m8-05, Painel do espectador)', () => {
    it('devolve null sem encontro em andamento — sem consultar ficha nenhuma', async () => {
      encontroRepositorio.recuperarAbertoDaCenaAtiva.mockResolvedValue(null);

      const resultado = await service.recuperarEncontroAtivoParaEspectador({ campanhaId: 5 });

      expect(resultado).toBeNull();
      expect(fichaService.listarFichas).not.toHaveBeenCalled();
      expect(fichaService.listarFichasParaAlvo).not.toHaveBeenCalled();
    });

    it('redige o encontro em andamento sem nenhuma ficha visível, sem validar o requisitante (mestre em prévia recebe o mesmo que o espectador real)', async () => {
      encontroRepositorio.recuperarAbertoDaCenaAtiva.mockResolvedValue(
        criarEncontroLinha({ status: EncontroStatusEnum.ATIVO, rodadaAtual: 1 }),
      );
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          id: 200,
          iniciativa: 21,
          fichaId: 30,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'SCP-1471-A',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 40,
            vidaMaxima: 52,
            defesa: 17,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const resultado = await service.recuperarEncontroAtivoParaEspectador({ campanhaId: 5 });

      // Nunca consulta quem pediu — não recebe JwtPayload nenhum, então não há como reusar a
      // identidade real do mestre-em-prévia por engano.
      expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
      expect(resultado?.combatentes[0]).toMatchObject({
        revelado: false,
        vidaAtual: 0,
        defesa: null,
      });
    });
  });

  describe('recuperarEncontroAtivoParaAlvo (m8-05, prévia de jogador)', () => {
    it('devolve null sem encontro em andamento', async () => {
      encontroRepositorio.recuperarAbertoDaCenaAtiva.mockResolvedValue(null);

      const resultado = await service.recuperarEncontroAtivoParaAlvo({
        campanhaId: 5,
        usuarioAlvoId: 40,
      });

      expect(resultado).toBeNull();
    });

    it('redige o encontro com a identidade do alvo, nunca do mestre requisitante — ficha visível ao alvo permanece revelada', async () => {
      encontroRepositorio.recuperarAbertoDaCenaAtiva.mockResolvedValue(
        criarEncontroLinha({ status: EncontroStatusEnum.ATIVO }),
      );
      fichaService.listarFichasParaAlvo.mockResolvedValue([{ id: 40 }]);
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({
          id: 200,
          iniciativa: 21,
          fichaId: 30,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'SCP-1471-A',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 40,
            vidaMaxima: 52,
            defesa: 17,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
        criarCombatenteLinha({
          id: 201,
          iniciativa: 14,
          fichaId: 40,
          nomeAvulso: null,
          vidaMaximaAvulso: null,
          vidaAtualAvulso: null,
          fichaNome: 'K. Amaral',
          tipoFicha: TipoFichaEnum.CRIATURA,
          fichaDados: {
            vidaAtual: 31,
            vidaMaxima: 31,
            defesa: 14,
            atributos: { destreza: 4 },
          } as unknown as EncontroCombatenteLinhaDto['fichaDados'],
        }),
      ]);

      const resultado = await service.recuperarEncontroAtivoParaAlvo({
        campanhaId: 5,
        usuarioAlvoId: 40,
      });

      expect(fichaService.listarFichasParaAlvo).toHaveBeenCalledWith({
        campanhaId: 5,
        usuarioAlvoId: 40,
      });
      const [criatura, propriaDoAlvo] = resultado?.combatentes ?? [];
      expect(criatura).toMatchObject({ revelado: false, vidaAtual: 0, defesa: null });
      expect(propriaDoAlvo).toMatchObject({ revelado: true, vidaAtual: 31, defesa: 14 });
    });
  });

  describe('sincronizarFichaAlterada', () => {
    it('não faz nada quando a ficha não pertence a nenhuma campanha', async () => {
      await service.sincronizarFichaAlterada({ fichaId: 30, campanhaId: null });

      expect(encontroRepositorio.listarAbertosPorCampanha).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirEncontroAlterado).not.toHaveBeenCalled();
    });

    it('não faz nada quando a campanha não tem encontro aberto', async () => {
      encontroRepositorio.listarAbertosPorCampanha.mockResolvedValue([]);

      await service.sincronizarFichaAlterada({ fichaId: 30, campanhaId: 5 });

      expect(encontroRepositorio.listarAbertosPorCampanha).toHaveBeenCalledWith({ campanhaId: 5 });
      expect(encontroRepositorio.listarCombatentes).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirEncontroAlterado).not.toHaveBeenCalled();
    });

    it('não faz nada quando a ficha não é combatente do encontro aberto', async () => {
      encontroRepositorio.listarAbertosPorCampanha.mockResolvedValue([criarEncontroLinha()]);
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({ fichaId: 99 }),
      ]);

      await service.sincronizarFichaAlterada({ fichaId: 30, campanhaId: 5 });

      expect(campanhaGateway.emitirEncontroAlterado).not.toHaveBeenCalled();
    });

    it('remonta e transmite o estado quando a ficha alterada é combatente do encontro aberto', async () => {
      encontroRepositorio.listarAbertosPorCampanha.mockResolvedValue([criarEncontroLinha()]);
      // `listarCombatentes` é consultado duas vezes: a checagem de pertencimento e a montagem do
      // estado (`montarEstado`) — mesma linha respondendo às duas chamadas.
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({ fichaId: 30 }),
      ]);

      await service.sincronizarFichaAlterada({ fichaId: 30, campanhaId: 5 });

      expect(campanhaGateway.emitirEncontroAlterado).toHaveBeenCalledWith(5, expect.any(Function));
    });

    it('com mais de um encontro aberto (cena ativa + cena planejada), transmite cada um em que a ficha é combatente', async () => {
      encontroRepositorio.listarAbertosPorCampanha.mockResolvedValue([
        criarEncontroLinha({ id: 50 }),
        criarEncontroLinha({ id: 51, cenaId: 901, cenaStatus: CenaStatusEnum.PLANEJADA }),
      ]);
      encontroRepositorio.listarCombatentes.mockResolvedValue([
        criarCombatenteLinha({ fichaId: 30 }),
      ]);

      await service.sincronizarFichaAlterada({ fichaId: 30, campanhaId: 5 });

      expect(campanhaGateway.emitirEncontroAlterado).toHaveBeenCalledTimes(2);
    });
  });

  it.each([
    ['fórmula de Iniciativa', 'validarFormula', () => service.alterarFormulaIniciativa({ id: 1, formula: '2d6' }, mestre)],
  ])('%s sai do motor da campanha (m12-07)', async (_nome, conta, operar) => {
    encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha({ motor: TipoMotorEnum.V5 }));
    encontroRepositorio.recuperarCombatentePorId.mockResolvedValue({ id: 1, encontroId: 50 });
    encontroRepositorio.listarCombatentes.mockResolvedValue([]);
    await expect(operar()).rejects.toThrow(`O motor 5.0.0 ainda não calcula "${conta}"`);
  });

  it('a ordem da 5.0.0 segue o livro dela: Destreza 0 no fim e jogador na frente do empate (m13-03)', async () => {
    encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha({ motor: TipoMotorEnum.V5 }));
    const criarAgente = (id: number, iniciativa: number, DESTREZA: number) => criarCombatenteLinha({
      id, iniciativa, fichaId: id, fichaMotor: TipoMotorEnum.V5, tipoFicha: TipoFichaEnum.JOGADOR,
      fichaDados: {
        escolhas: {
          atributos: {
            DESTREZA, INTELECTO: 1, FORCA: 1, MEDICINA: 1, LUTA: 1, PONTARIA: 1, SENTIDOS: 1, VIGOR: 1,
            VONTADE: 1, SOCIAL: 1,
          },
        },
        estado: { vidaAtual: 5, energiaAtual: 5 },
      } as never,
    });
    encontroRepositorio.listarCombatentes.mockResolvedValue([
      criarAgente(1, 30, 0), criarAgente(2, 12, 3), criarAgente(3, 12, 4),
    ]);
    const { ordemRodada } = await service.recuperarEncontro({ id: 50 }, mestre);
    expect(ordemRodada.map((turno) => turno.combatenteId)).toEqual([3, 2, 1]);
  });

  it('Vida e Energia de combatente são recusadas pelo site de outra versão (m12-07)', async () => {
    encontroRepositorio.recuperarPorId.mockResolvedValue(criarEncontroLinha());
    encontroRepositorio.recuperarCombatentePorId.mockResolvedValue({
      id: 1, encontroId: 50, fichaId: 3, fichaMotor: TipoMotorEnum.V5, tipoFicha: TipoFichaEnum.JOGADOR,
    });
    for (const operar of [
      () => service.ajustarVida({ id: 1, delta: -1, origemTexto: null }, mestre),
      () => service.ajustarEnergia({ id: 1, delta: -1, origemTexto: null }, mestre),
    ]) {
      const erro: unknown = await operar().then(() => null, (motivo: unknown) => motivo);
      expect(erro).toBeInstanceOf(BusinessException);
      expect((erro as BusinessException).getResponse()).toMatchObject({
        mensagem: 'Esta ficha é das regras 5.0.0. Abra o site dessa versão para alterá-la.',
      });
    }
  });

  // O pedido sem os campos é recusado antes de qualquer leitura ou gravação (P-164, P-169).
  it.each([
    ['adicionarCombatente', () => service.adicionarCombatente({ encontroId: 1 } as never, { sub: 7 } as never)],
    ['atribuirIniciativa', () => service.atribuirIniciativa({ id: 1 } as never, { sub: 7 } as never)],
    ['ajustarVida', () => service.ajustarVida({ id: 1 } as never, { sub: 7 } as never)],
    ['aplicarCondicao', () => service.aplicarCondicao({ id: 1 } as never, { sub: 7 } as never)],
    ['rolarIniciativasFaltantes', () => service.rolarIniciativasFaltantes({ encontroId: 1 } as never, { sub: 7 } as never)],
  ])('recusa %s sem os campos', async (_metodo, chamar) => {
    await expect(chamar()).rejects.toMatchObject({ response: { mensagem: 'Dados inválidos' } });
  });
});
