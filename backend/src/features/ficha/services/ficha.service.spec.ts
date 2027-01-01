import { PRESET_INICIATIVA_PADRAO } from '../ficha-presets-padrao';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type {
  FichaCriaturaDadosDto,
  FichaIdentidadeDto,
  FichaInternoAlterarDto,
  FichaInternoCriarDto,
  FichaJogadorDadosDto,
  FichaOrigemDto,
  FichaRecuperadaDto,
  FichaVitalidadeAlterarDto,
} from '@contratados-rpg/shared/dtos/ficha';
import {
  CadenciaEnum,
  ClasseEnum,
  ComportamentoCriaturaEnum,
  FormacaoBonusEnum,
  HabilidadeCategoriaEnum,
  ModificadorCriaturaEnum,
  NivelAmeacaEnum,
  OrigemCriaturaEnum,
  PorteCriaturaEnum,
  TenacidadeEnum,
  TipoDanoEnum,
  TipoUsuarioEnum,
  ItemCategoriaEnum,
  ModificacaoEfeitoTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoFichaEnum,
  TipoMotorEnum,
} from '@contratados-rpg/shared/enums';
import {
  calcularDerivados,
  calcularEnergia,
  calcularVida,
} from '@contratados-rpg/shared/regras/agente';
import type { CarrinhoItemDto } from '@contratados-rpg/shared/regras/compras';
import { CondicaoEnum } from '@contratados-rpg/shared/motores/v5/enums';
import {
  criarFichaVazia,
  separarDados,
  type AgenteFichaDto,
} from '@contratados-rpg/shared/motores/v5/gravacao';
import { StorageFolderEnum, type StorageProvider } from '../../../core/storage';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../../core/exceptions';
import type { CampanhaGateway } from '../../../core/gateway/campanha.gateway';
import { contextoMotor } from '../../../core/motor';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import type { CampanhaRepository } from '../../campanha/repositories/campanha.repository';
import type { CampanhaService } from '../../campanha/services/campanha.service';
import { omitirCamposPrivados } from '../utils/ficha-campos-privados.util';
import type { FichaRepository } from '../repositories/ficha.repository';
import { FichaService } from './ficha.service';

interface FichaRepositorioDublado {
  criarFicha: ReturnType<typeof vi.fn>;
  recuperarPorId: ReturnType<typeof vi.fn>;
  listarPorCampanha: ReturnType<typeof vi.fn>;
  listarVisiveisParaUsuario: ReturnType<typeof vi.fn>;
  listarPorUsuario: ReturnType<typeof vi.fn>;
  recuperarAcesso: ReturnType<typeof vi.fn>;
  concederAcesso: ReturnType<typeof vi.fn>;
  revogarAcesso: ReturnType<typeof vi.fn>;
  listarAcessos: ReturnType<typeof vi.fn>;
  alterarFicha: ReturnType<typeof vi.fn>;
  alterarVitalidade: ReturnType<typeof vi.fn>;
  alterarImagem: ReturnType<typeof vi.fn>;
  alterarInventario: ReturnType<typeof vi.fn>;
  excluirFicha: ReturnType<typeof vi.fn>;
  atribuirCampanha: ReturnType<typeof vi.fn>;
  avaliarAcessoMotor: ReturnType<typeof vi.fn>;
}

interface StorageProviderDublado {
  saveImage: ReturnType<typeof vi.fn>;
  deleteImage: ReturnType<typeof vi.fn>;
  readText: ReturnType<typeof vi.fn>;
  saveText: ReturnType<typeof vi.fn>;
}

interface CampanhaRepositorioDublado {
  recuperarMembro: Mock<CampanhaRepository['recuperarMembro']>;
  recuperarInventario: Mock<CampanhaRepository['recuperarInventario']>;
  alterarInventario: Mock<CampanhaRepository['alterarInventario']>;
  contarCampanhasComoMestre: Mock<CampanhaRepository['contarCampanhasComoMestre']>;
}

interface CampanhaServiceDublado {
  validarAcessoInventario: ReturnType<typeof vi.fn>;
  ehEspectador: ReturnType<typeof vi.fn>;
  ehJogador: ReturnType<typeof vi.fn>;
  ehMestre: ReturnType<typeof vi.fn>;
}

interface CampanhaGatewayDublado {
  avisarFichaMudouDeRecorte: ReturnType<typeof vi.fn>;
  emitirFichaCriada: ReturnType<typeof vi.fn>;
  emitirFichaAlterada: ReturnType<typeof vi.fn>;
  emitirFichaRecortesAlterados: ReturnType<typeof vi.fn>;
  emitirFichaVisibilidadeAlterada: ReturnType<typeof vi.fn>;
  emitirFichaRemovidaDaCampanha: ReturnType<typeof vi.fn>;
  emitirAcessoRevogado: ReturnType<typeof vi.fn>;
  expulsarUsuarioDaFicha: ReturnType<typeof vi.fn>;
  emitirInventarioAlterado: ReturnType<typeof vi.fn>;
}

/**
 * Documento de jogo base para a classe COMBATENTE nível 1, sem Maestria (`maestria: null`). Após
 * m3-10 o backend não trava mais faixas do estado — só a regra de Maestria; os máximos são snapshot
 * na criação. Ponto de partida dos testes; cada caso sobrescreve o necessário.
 */
function criarDados(overrides: Partial<FichaJogadorDadosDto> = {}): FichaJogadorDadosDto {
  return {
    classe: ClasseEnum.COMBATENTE,
    arquetipo: null,
    nivel: 1,
    prestigio: 0,
    atributos: {
      destreza: 2,
      forca: 1,
      luta: 1,
      pontaria: 1,
      vigor: 2,
      intelecto: 1,
      medicina: 1,
      sentidos: 1,
      social: 1,
      vontade: 1,
    },
    maestria: null,
    estado: {
      vidaAtual: 40,
      energiaAtual: 10,
      sequelas: [],
      traumas: [],
      lesoes: [],
    },
    habilidades: [],
    inventario: { itens: [], amplificadores: [] },
    anotacoes: '',
    ...overrides,
  };
}

/**
 * Documento de ficha de criatura coerente com `shared/regras/criatura` (m4-02) — mesmos valores
 * do caso de teste "A Estátua" (`shared/src/motores/v4/criatura/a-estatua.spec.ts`), com a Fraqueza
 * já ajustada ao mínimo real (26, divergência documentada em m4-02: o próprio exemplo do guia usa
 * 20, abaixo do mínimo que a fórmula do mesmo documento exige). Ponto de partida dos testes desta
 * task; cada caso sobrescreve o necessário.
 */
function criarDadosCriatura(overrides: Partial<FichaCriaturaDadosDto> = {}): FichaCriaturaDadosDto {
  return {
    identidade: {
      origem: OrigemCriaturaEnum.SCP_ADAPTADO,
      conceito: 'Uma figura de pedra humanoide que só se move quando ninguém a observa diretamente.',
      naturezaFisica: 'Humanoide, altura entre 1,8m e 2,1m, aparência de pedra calcária escura.',
      comportamento: ComportamentoCriaturaEnum.CACADORA,
      motivacao: 'Desconhecida.',
      ganchoUnico: 'Imóvel enquanto observada. Letal em frações de segundo quando não é.',
    },
    na: NivelAmeacaEnum.MEDIA,
    vd: 30,
    atributos: {
      forca: 3, destreza: 4, luta: 5, pontaria: 2,
      vigor: 3, intelecto: 2, medicina: 2, sentidos: 3,
      social: 0, vontade: 2,
    },
    modificadores: {
      destreza: ModificadorCriaturaEnum.FORTE,
      luta: ModificadorCriaturaEnum.FORTE,
      forca: ModificadorCriaturaEnum.MEDIO,
      vigor: ModificadorCriaturaEnum.MEDIO,
      sentidos: ModificadorCriaturaEnum.MEDIO,
      intelecto: ModificadorCriaturaEnum.FRACO,
      medicina: ModificadorCriaturaEnum.FRACO,
      vontade: ModificadorCriaturaEnum.FRACO,
      pontaria: ModificadorCriaturaEnum.FRAGIL,
      social: ModificadorCriaturaEnum.FRAGIL,
    },
    tenacidade: TenacidadeEnum.PADRAO,
    vidaMaxima: 1050,
    vidaAtual: 1050,
    defesa: 30,
    resistencias: [
      { tipo: TipoDanoEnum.FISICO, subtipo: null, valor: 36 },
      { tipo: TipoDanoEnum.BALISTICO, subtipo: null, valor: 16 },
    ],
    fraquezas: [{ tipo: TipoDanoEnum.EXPLOSAO, subtipo: null, valor: 26 }],
    porte: PorteCriaturaEnum.MEDIO,
    deslocamento: { terrestre: 9 },
    cadencia: CadenciaEnum.SINGULAR,
    ataques: [],
    habilidades: [],
    ...overrides,
  };
}

/**
 * Snapshot que o backend grava na criação (m3-10): Vida/Energia máximas + bloco `derivados` +
 * o preset de Iniciativa (m3-47).
 */
function comSnapshot(dados: FichaJogadorDadosDto): FichaJogadorDadosDto {
  return {
    ...dados,
    estado: {
      ...dados.estado,
      vidaMaxima: calcularVida({ classe: dados.classe, nivel: dados.nivel, vigor: dados.atributos.vigor }),
      energiaMaxima: calcularEnergia({
        classe: dados.classe,
        nivel: dados.nivel,
        destreza: dados.atributos.destreza,
      }),
    },
    derivados: calcularDerivados(dados.classe, dados.nivel, dados.atributos, dados.habilidades),
    rolagens: [...(dados.rolagens ?? []), PRESET_INICIATIVA_PADRAO],
  };
}

/**
 * Atributos mínimos para fixtures de `FichaResumoInternoDto` (ajuste pós-m2-19) — o `paraResumoPublico`
 * agora chama `calcularContraAtaqueAoVivo` (`calcularDerivados`) sempre que o fixture não define
 * `contraAtaque`, então qualquer resumo passado por ele precisa de `atributos`/`habilidades` válidos,
 * mesmo quando o teste não se importa com o resultado de Contra-ataque em si.
 */
const ATRIBUTOS_RESUMO = criarDados().atributos;

/** Origem válida (m3-24) — 2 Formações, uma com parâmetro exigido e outra sem, Especialidade e Saber de Campo. */
function criarOrigem(overrides: Partial<FichaOrigemDto> = {}): FichaOrigemDto {
  return {
    nome: 'Ex-Militar',
    descricao: 'Serviu nas forças armadas antes de ser recrutado pela Fundação.',
    formacao: [
      { bonus: FormacaoBonusEnum.MOVIMENTO_DESLOCAMENTO, parametro: null, texto: '+1 de Deslocamento' },
      {
        bonus: FormacaoBonusEnum.COMBATE_DADO_CATEGORIA_ARMA,
        parametro: 'Armas de Fogo',
        texto: '+1 dado em testes com Armas de Fogo',
      },
    ],
    especialidade: { gatilho: 'Sob fogo direto', efeito: '+1 dado em um teste' },
    saberDeCampo: 'Táticas de combate urbano',
    ...overrides,
  };
}

function criarIdentidade(overrides: Partial<FichaIdentidadeDto> = {}): FichaIdentidadeDto {
  return {
    personalidade: 'Valente',
    origem: criarOrigem(),
    ...overrides,
  };
}

describe('FichaService', () => {
  let fichaRepositorio: FichaRepositorioDublado;
  let campanhaRepositorio: CampanhaRepositorioDublado;
  let campanhaServiceDublado: CampanhaServiceDublado;
  let campanhaGateway: CampanhaGatewayDublado;
  let storageProvider: StorageProviderDublado;
  let service: FichaService;

  const usuarioDono: JwtPayload = { sub: 10, login: 'agente.dono', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };
  const usuarioMestre: JwtPayload = { sub: 7, login: 'mestre.contratados', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };
  const usuarioMembro: JwtPayload = { sub: 42, login: 'agente.novato', tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1 };

  const fichaPersistida: FichaRecuperadaDto = {
    id: 5,
    campanhaId: 3,
    usuarioId: usuarioDono.sub,
    nome: 'Agente Alfa',
    cor: null,
    imagemUrl: null,
    imagemFoco: null,
    oculta: false,
    dados: criarDados(),
  };

  /** A ficha como vai para a sala: sem o que só o dono e o mestre leem (m3-50). */
  function montarAviso(ficha: FichaRecuperadaDto) {
    const dados: Record<string, unknown> = { ...ficha.dados };
    delete dados['historia'];
    delete dados['anotacoes'];
    return { ...ficha, dados };
  }

  beforeEach(() => {
    fichaRepositorio = {
      criarFicha: vi.fn(),
      recuperarPorId: vi.fn(),
      listarPorCampanha: vi.fn(),
      listarVisiveisParaUsuario: vi.fn(),
      listarPorUsuario: vi.fn(),
      recuperarAcesso: vi.fn(),
      concederAcesso: vi.fn(),
      revogarAcesso: vi.fn(),
      listarAcessos: vi.fn().mockResolvedValue([]),
      alterarFicha: vi.fn(),
      alterarVitalidade: vi.fn(),
      alterarImagem: vi.fn(),
      alterarInventario: vi.fn(),
      excluirFicha: vi.fn(),
      atribuirCampanha: vi.fn(),
      avaliarAcessoMotor: vi.fn().mockResolvedValue(true),
    };
    campanhaRepositorio = {
      recuperarMembro: vi.fn(),
      recuperarInventario: vi.fn(),
      alterarInventario: vi.fn(),
      contarCampanhasComoMestre: vi.fn(),
    };
    campanhaServiceDublado = {
      validarAcessoInventario: vi.fn(),
      ehEspectador: vi.fn(
        ({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === TipoCampanhaMembroPapelEnum.ESPECTADOR,
      ),
      ehJogador: vi.fn(
        ({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === TipoCampanhaMembroPapelEnum.JOGADOR,
      ),
      ehMestre: vi.fn(
        ({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === TipoCampanhaMembroPapelEnum.MESTRE,
      ),
    };
    campanhaGateway = {
      avisarFichaMudouDeRecorte: vi.fn(),
      emitirFichaCriada: vi.fn(),
      emitirFichaAlterada: vi.fn(),
      emitirFichaRecortesAlterados: vi.fn(),
      emitirFichaVisibilidadeAlterada: vi.fn(),
      emitirFichaRemovidaDaCampanha: vi.fn(),
      emitirAcessoRevogado: vi.fn(),
      expulsarUsuarioDaFicha: vi.fn().mockResolvedValue(undefined),
      emitirInventarioAlterado: vi.fn(),
    };
    storageProvider = {
      saveImage: vi.fn(),
      deleteImage: vi.fn(),
      readText: vi.fn(),
      saveText: vi.fn(),
    };
    service = new FichaService(
      fichaRepositorio as unknown as FichaRepository,
      campanhaRepositorio as unknown as CampanhaRepository,
      campanhaServiceDublado as unknown as CampanhaService,
      campanhaGateway as unknown as CampanhaGateway,
      storageProvider as unknown as StorageProvider,
    { execute: (operacao: () => Promise<unknown>) => operacao() } as never,
    );
  });

  describe('avaliarIdentidadeRolagem', () => {
    it.each([
      [10, TipoCampanhaMembroPapelEnum.JOGADOR, false],
      [7, TipoCampanhaMembroPapelEnum.MESTRE, false],
      [42, TipoCampanhaMembroPapelEnum.JOGADOR, true],
      [42, TipoCampanhaMembroPapelEnum.ESPECTADOR, true],
      [null, null, true],
    ])('ficha oculta: observador %s, papel %s, reserva %s', async (usuarioId, papel, reservada) => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, oculta: true });
      campanhaRepositorio.recuperarMembro.mockResolvedValue(papel ? { papel } : null);
      fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });
      expect(await service.avaliarIdentidadeRolagem({ fichaId: 5, usuarioId })).toBe(reservada);
    });

    it.each([
      { oculta: false },
      { oculta: true, campanhaId: null },
      { oculta: true, tipo: TipoFichaEnum.CRIATURA },
      { oculta: true, tipo: TipoFichaEnum.NPC },
    ])('preserva os outros contratos de identidade: %o', async alteracoes => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, ...alteracoes });
      expect(await service.avaliarIdentidadeRolagem({ fichaId: 5, usuarioId: null })).toBe(false);
      expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
    });

    it('reserva com segurança a ficha inexistente e propaga falha de infraestrutura', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);
      expect(await service.avaliarIdentidadeRolagem({ fichaId: 5, usuarioId: 7 })).toBe(true);
      fichaRepositorio.recuperarPorId.mockRejectedValue(new Error('banco indisponível'));
      await expect(service.avaliarIdentidadeRolagem({ fichaId: 5, usuarioId: 7 })).rejects.toThrow('banco indisponível');
    });
  });

  describe('criarFicha', () => {
    it('cria a ficha do tipo JOGADOR com dono = usuário autenticado quando ele é membro', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      const fichaCriada = { id: 5, campanhaId: 3, usuarioId: usuarioDono.sub, nome: 'Agente Alfa', dados: criarDados() };
      fichaRepositorio.criarFicha.mockResolvedValue(fichaCriada);

      const resultado = await service.criarFicha(
        { campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() },
        usuarioDono,
      );

      expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
        tipo: TipoFichaEnum.JOGADOR,
        motor: TipoMotorEnum.V4,
        nome: 'Agente Alfa',
        cor: null,
        // m3-10: o backend grava o snapshot de Vida/Energia máximas na criação.
        dados: comSnapshot(criarDados()),
      });
      expect(campanhaGateway.emitirFichaCriada).toHaveBeenCalledWith(fichaCriada);
      expect(resultado).toBe(fichaCriada);
    });

    it('grava o snapshot de Vida/Energia máximas no documento ao criar (m3-10)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });

      await service.criarFicha(
        { campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() },
        usuarioDono,
      );

      const [argumentoCriacao] = fichaRepositorio.criarFicha.mock.calls[0] as [FichaInternoCriarDto];
      const dadosPersistidos = argumentoCriacao.dados;
      expect(dadosPersistidos.estado.vidaMaxima).toBe(
        calcularVida({ classe: ClasseEnum.COMBATENTE, nivel: 1, vigor: 2 }),
      );
      expect(dadosPersistidos.estado.energiaMaxima).toBe(
        calcularEnergia({ classe: ClasseEnum.COMBATENTE, nivel: 1, destreza: 2 }),
      );
    });

    it('snapshot de derivados na criação já reflete o delta de Formação da Origem (m3-41)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });

      // Origem com MOVIMENTO_DESLOCAMENTO (+1m) — cliente não manda `derivados`, o backend deriva do zero.
      await service.criarFicha(
        {
          campanhaId: 3,
          nome: 'Agente Alfa',
          dados: criarDados({ identidade: criarIdentidade() }),
        },
        usuarioDono,
      );

      const [argumentoCriacao] = fichaRepositorio.criarFicha.mock.calls[0] as [FichaInternoCriarDto];
      const derivadosSemOrigem = calcularDerivados(ClasseEnum.COMBATENTE, 1, criarDados().atributos, []);
      expect(argumentoCriacao.dados.derivados?.deslocamento).toBe((derivadosSemOrigem.deslocamento ?? 0) + 1);
    });

    it('snapshot de derivados na criação não muda sem Origem definida (m3-41)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });

      await service.criarFicha({ campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() }, usuarioDono);

      const [argumentoCriacao] = fichaRepositorio.criarFicha.mock.calls[0] as [FichaInternoCriarDto];
      expect(argumentoCriacao.dados.derivados).toEqual(
        calcularDerivados(ClasseEnum.COMBATENTE, 1, criarDados().atributos, []),
      );
    });

    it('gera o preset de Iniciativa (DESd6) automaticamente na criação (m3-47)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });

      await service.criarFicha({ campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() }, usuarioDono);

      const [argumentoCriacao] = fichaRepositorio.criarFicha.mock.calls[0] as [FichaInternoCriarDto];
      expect(argumentoCriacao.dados.rolagens).toEqual([PRESET_INICIATIVA_PADRAO]);
    });

    it('não duplica o preset de Iniciativa quando o cliente já manda um preset de mesmo nome (m3-47)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });

      const presetPersonalizado = { ...PRESET_INICIATIVA_PADRAO, formula: '1d6' };
      await service.criarFicha(
        { campanhaId: 3, nome: 'Agente Alfa', dados: criarDados({ rolagens: [presetPersonalizado] }) },
        usuarioDono,
      );

      const [argumentoCriacao] = fichaRepositorio.criarFicha.mock.calls[0] as [FichaInternoCriarDto];
      expect(argumentoCriacao.dados.rolagens).toEqual([presetPersonalizado]);
    });

    it('lança UnauthorizedAccessException quando o autor não é membro da campanha', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(
        service.criarFicha({ campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o autor é ESPECTADOR (m8-02)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(
        service.criarFicha({ campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    it('mestre cria a ficha em nome de outro membro (usuarioId no dto)', async () => {
      campanhaRepositorio.recuperarMembro.mockImplementation((dto: { usuarioId: number }) =>
        Promise.resolve(
          dto.usuarioId === usuarioMestre.sub
            ? { papel: TipoCampanhaMembroPapelEnum.MESTRE }
            : { papel: TipoCampanhaMembroPapelEnum.JOGADOR },
        ),
      );
      const fichaCriada = {
        id: 6,
        campanhaId: 3,
        usuarioId: usuarioMembro.sub,
        nome: 'Ficha do Jogador',
        dados: criarDados(),
      };
      fichaRepositorio.criarFicha.mockResolvedValue(fichaCriada);

      const resultado = await service.criarFicha(
        { campanhaId: 3, usuarioId: usuarioMembro.sub, nome: 'Ficha do Jogador', dados: criarDados() },
        usuarioMestre,
      );

      expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith(
        expect.objectContaining({ campanhaId: 3, usuarioId: usuarioMembro.sub }),
      );
      expect(resultado).toBe(fichaCriada);
    });

    it('lança UnauthorizedAccessException quando um membro comum tenta criar ficha para outro', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.criarFicha(
          { campanhaId: 3, usuarioId: usuarioMembro.sub, nome: 'Ficha Alheia', dados: criarDados() },
          usuarioDono,
        ),
      ).rejects.toThrow(UnauthorizedAccessException);
      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o mestre indica um usuarioId que não é membro', async () => {
      campanhaRepositorio.recuperarMembro.mockImplementation((dto: { usuarioId: number }) =>
        Promise.resolve(dto.usuarioId === usuarioMestre.sub ? { papel: TipoCampanhaMembroPapelEnum.MESTRE } : null),
      );

      await expect(
        service.criarFicha(
          { campanhaId: 3, usuarioId: 999, nome: 'Fantasma', dados: criarDados() },
          usuarioMestre,
        ),
      ).rejects.toThrow(ResourceNotFoundException);
      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    it('permite Vida atual acima da máxima e valores fora das faixas antigas (liberdade total, m3-10)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });

      // Vida atual altíssima, atributo fora do teto antigo e nível "impossível": o backend não trava.
      await expect(
        service.criarFicha(
          {
            campanhaId: 3,
            nome: 'Agente Alfa',
            dados: criarDados({
              nivel: 99,
              atributos: {
                destreza: 99,
                forca: 1,
                luta: 1,
                pontaria: 1,
                vigor: 2,
                intelecto: 1,
                medicina: 1,
                sentidos: 1,
                social: 1,
                vontade: 1,
              },
              estado: { vidaAtual: 9999, energiaAtual: 10, sequelas: [], traumas: [], lesoes: [] },
            }),
          },
          usuarioDono,
        ),
      ).resolves.toBeDefined();

      expect(fichaRepositorio.criarFicha).toHaveBeenCalled();
    });

    it('lança BusinessException para Maestria inválida (atributo com menos de 6 pontos)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.criarFicha(
          { campanhaId: 3, nome: 'Agente Alfa', dados: criarDados({ maestria: 'forca' }) },
          usuarioDono,
        ),
      ).rejects.toThrow(BusinessException);

      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    describe('forma da Identidade (m3-24)', () => {
      beforeEach(() => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.criarFicha.mockResolvedValue({ id: 5 });
      });

      it('aceita uma ficha com Identidade válida', async () => {
        await expect(
          service.criarFicha(
            { campanhaId: 3, nome: 'Agente Alfa', dados: criarDados({ identidade: criarIdentidade() }) },
            usuarioDono,
          ),
        ).resolves.toBeDefined();
      });

      it('aceita uma ficha sem o bloco identidade (retrocompatível, anterior à m3-23)', async () => {
        await expect(
          service.criarFicha({ campanhaId: 3, nome: 'Agente Alfa', dados: criarDados() }, usuarioDono),
        ).resolves.toBeDefined();
      });

      it('lança BusinessException para Personalidade com mais de uma palavra', async () => {
        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ personalidade: 'Muito Valente' }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it.each([1, 3])('lança BusinessException quando a Formação tem %i entradas', async (quantidade) => {
        const origem = criarOrigem({
          formacao: Array.from({ length: quantidade }, () => criarOrigem().formacao[0]),
        });

        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando o bônus de Formação não existe em FormacaoBonusEnum', async () => {
        const origem = criarOrigem({
          formacao: [
            { bonus: 'BONUS_INEXISTENTE' as FormacaoBonusEnum, parametro: null, texto: 'Bônus inventado' },
            criarOrigem().formacao[1],
          ],
        });

        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando falta o parâmetro exigido pela definição da Formação', async () => {
        const origem = criarOrigem({
          formacao: [
            { bonus: FormacaoBonusEnum.COMBATE_DADO_CATEGORIA_ARMA, parametro: null, texto: 'Sem parâmetro' },
            criarOrigem().formacao[0],
          ],
        });

        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando falta o texto de uma Formação (mesmo com bônus custom)', async () => {
        const origem = criarOrigem({
          formacao: [{ bonus: null, parametro: null, texto: '' }, criarOrigem().formacao[1]],
        });

        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando o gatilho da Especialidade está vazio (m3-41 — acoplada à Origem)', async () => {
        const origem = criarOrigem({
          especialidade: { gatilho: '   ', efeito: '+1 dado em um teste' },
        });

        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando o efeito da Especialidade está vazio', async () => {
        const origem = criarOrigem({
          especialidade: { gatilho: 'Sob fogo direto', efeito: '   ' },
        });

        await expect(
          service.criarFicha(
            {
              campanhaId: 3,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it.each(['nome', 'saberDeCampo'] as const)(
        'lança BusinessException quando a Origem não tem %s',
        async (campo) => {
          const origem = criarOrigem({ [campo]: '   ' });

          await expect(
            service.criarFicha(
              {
                campanhaId: 3,
                nome: 'Agente Alfa',
                dados: criarDados({ identidade: criarIdentidade({ origem }) }),
              },
              usuarioDono,
            ),
          ).rejects.toThrow(BusinessException);
          expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
        },
      );

      describe('Experimento com Peculiaridade zera a Origem (m3-41)', () => {
        const peculiaridade = {
          nome: 'Peculiaridade',
          categoria: HabilidadeCategoriaEnum.SUBCLASSE,
          custoEnergia: 0,
          descricao: '...',
        };

        it('lança BusinessException quando um Experimento com Peculiaridade tenta salvar Origem', async () => {
          await expect(
            service.criarFicha(
              {
                campanhaId: 3,
                nome: 'Agente Alfa',
                dados: criarDados({
                  classe: ClasseEnum.EXPERIMENTO_BESTIAL,
                  habilidades: [peculiaridade],
                  identidade: criarIdentidade(),
                }),
              },
              usuarioDono,
            ),
          ).rejects.toThrow(BusinessException);
          expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
        });

        it('aceita um Experimento com Peculiaridade sem Origem definida', async () => {
          await expect(
            service.criarFicha(
              {
                campanhaId: 3,
                nome: 'Agente Alfa',
                dados: criarDados({
                  classe: ClasseEnum.EXPERIMENTO_BESTIAL,
                  habilidades: [peculiaridade],
                  identidade: criarIdentidade({ origem: null }),
                }),
              },
              usuarioDono,
            ),
          ).resolves.toBeDefined();
        });

        it('aceita um Experimento com Origem quando ele não tem a Peculiaridade', async () => {
          await expect(
            service.criarFicha(
              {
                campanhaId: 3,
                nome: 'Agente Alfa',
                dados: criarDados({ classe: ClasseEnum.EXPERIMENTO_BESTIAL, identidade: criarIdentidade() }),
              },
              usuarioDono,
            ),
          ).resolves.toBeDefined();
        });

        it('aceita uma classe base com Origem, mesmo com uma habilidade chamada "Peculiaridade" (categoria errada)', async () => {
          await expect(
            service.criarFicha(
              {
                campanhaId: 3,
                nome: 'Agente Alfa',
                dados: criarDados({
                  habilidades: [{ ...peculiaridade, categoria: HabilidadeCategoriaEnum.GERAL }],
                  identidade: criarIdentidade(),
                }),
              },
              usuarioDono,
            ),
          ).resolves.toBeDefined();
        });
      });
    });

    describe('ficha solta no acervo (m3-28 — sem campanhaId)', () => {
      it('cria a ficha sem campanha, dono = autenticado, sem validar membro nem emitir evento', async () => {
        const fichaCriada = { id: 5, campanhaId: null, usuarioId: usuarioDono.sub, nome: 'Solta', dados: criarDados() };
        fichaRepositorio.criarFicha.mockResolvedValue(fichaCriada);

        const resultado = await service.criarFicha({ nome: 'Solta', dados: criarDados() }, usuarioDono);

        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
        expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
          campanhaId: null,
          usuarioId: usuarioDono.sub,
          tipo: TipoFichaEnum.JOGADOR,
          motor: TipoMotorEnum.V4,
          nome: 'Solta',
          cor: null,
          dados: comSnapshot(criarDados()),
        });
        expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
        expect(resultado).toBe(fichaCriada);
      });

      it('ignora usuarioId do dto — sem campanha não há mestre para atribuir a outro dono', async () => {
        fichaRepositorio.criarFicha.mockResolvedValue({
          id: 5,
          campanhaId: null,
          usuarioId: usuarioDono.sub,
          nome: 'Solta',
          dados: criarDados(),
        });

        await service.criarFicha(
          { usuarioId: usuarioMembro.sub, nome: 'Solta', dados: criarDados() },
          usuarioDono,
        );

        expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith(
          expect.objectContaining({ usuarioId: usuarioDono.sub }),
        );
      });

      it('ainda valida a Maestria mesmo sem campanha', async () => {
        await expect(
          service.criarFicha(
            { nome: 'Solta', dados: criarDados({ maestria: 'destreza' }) },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });
    });
  });

  describe('listarAcervo', () => {
    it('lista todas as fichas do autenticado, com e sem campanha (m3-28)', async () => {
      const fichas = [
        { id: 5, campanhaId: 3, campanhaNome: 'Operação Alfa', usuarioId: usuarioDono.sub, nome: 'Kane', cor: null },
        { id: 6, campanhaId: null, campanhaNome: null, usuarioId: usuarioDono.sub, nome: 'Solta', cor: null },
      ];
      fichaRepositorio.listarPorUsuario.mockResolvedValue(
        fichas.map((ficha) => ({ ...ficha, atributos: ATRIBUTOS_RESUMO, habilidades: [] })),
      );

      const resultado = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(fichaRepositorio.listarPorUsuario)
        .toHaveBeenCalledWith({ usuarioId: usuarioDono.sub, motor: TipoMotorEnum.V4 });
      // `toMatchObject` (não `toBe`/`toEqual`): o service agora reduz cada `FichaResumoInternoDto` a
      // um `FichaResumoDto` público novo (`paraResumoPublico`) — não a mesma referência — que carrega
      // campos extras (`prestigio`/`defesa`/.../`sobrecarregado`) ausentes deste fixture enxuto.
      expect(resultado).toMatchObject(fichas);
    });
  });

  // Sobrecarregado do mini-card (m3-52 follow-up): computado com exatidão via
  // `calcularResumoCompras` (shared/regras/compras), não uma aproximação em SQL — prova as duas
  // exclusões que o cálculo precisa acertar (Armazenamento vestido, item em sub-inventário) e o
  // retrocompat de ficha sem `derivados.inventarioMaximo` salvo.
  describe('sobrecarregado (mini-card do painel)', () => {
    const item = (sobrescritas: Partial<CarrinhoItemDto>): CarrinhoItemDto => ({
      nome: 'Item',
      categoria: ItemCategoriaEnum.CORPO_A_CORPO,
      custo: 0,
      peso: 1,
      quantidade: 1,
      guardada: true,
      modificacoes: [],
      ...sobrescritas,
    });

    const fichaInterna = (sobrescritas: Record<string, unknown>) => ({
      id: 5,
      campanhaId: null,
      campanhaNome: null,
      usuarioId: usuarioDono.sub,
      nome: 'Kane',
      cor: null,
      tipo: TipoFichaEnum.JOGADOR,
      classe: ClasseEnum.COMBATENTE,
      arquetipo: null,
      nivel: 1,
      vidaAtual: 10,
      energiaAtual: 5,
      morrendo: false,
      machucado: false,
      inconsciente: false,
      atributos: ATRIBUTOS_RESUMO,
      habilidades: [],
      itens: [] as CarrinhoItemDto[],
      amplificadores: [],
      dinheiro: 0,
      vontade: 2,
      inventarioMaximo: 5,
      ...sobrescritas,
    });

    it('true quando o peso dos itens do inventário principal excede o máximo', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([
        fichaInterna({ itens: [item({ peso: 6 })], inventarioMaximo: 5 }),
      ]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.sobrecarregado).toBe(true);
    });

    it('false quando o peso não excede o máximo', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([
        fichaInterna({ itens: [item({ peso: 3 })], inventarioMaximo: 5 }),
      ]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.sobrecarregado).toBe(false);
    });

    it('undefined quando a ficha não tem derivados.inventarioMaximo salvo (retrocompat)', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([
        fichaInterna({ itens: [item({ peso: 999 })], inventarioMaximo: undefined }),
      ]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.sobrecarregado).toBeUndefined();
    });

    it('não conta o peso de Armazenamento vestido (guardada=false) contra o inventário principal', async () => {
      // Mochila vestida de peso 10, sozinha, ultrapassaria um máximo de 5 se contasse — mas uma
      // Armazenamento vestida amplia o inventário, não ocupa espaço nele (mesma regra de
      // `calcularTotaisCarrinho`/`ocupaPeso`, shared/regras/compras).
      fichaRepositorio.listarPorUsuario.mockResolvedValue([
        fichaInterna({
          itens: [item({ categoria: ItemCategoriaEnum.ARMAZENAMENTO, guardada: false, peso: 10 })],
          inventarioMaximo: 5,
        }),
      ]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.sobrecarregado).toBe(false);
    });

    it('não conta o peso de item dentro de um sub-inventário/container (m3-44) contra o principal', async () => {
      // Item de peso 10 guardado numa Pochete (containerId) pesaria contra o máximo de 5 se
      // contasse contra o inventário principal — mas ele só pesa contra a capacidade do container.
      fichaRepositorio.listarPorUsuario.mockResolvedValue([
        fichaInterna({
          itens: [item({ peso: 10, containerId: 'pochete-1' })],
          inventarioMaximo: 5,
        }),
      ]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.sobrecarregado).toBe(false);
    });
  });

  // Contra-ataque ao vivo (ajuste pós-m2-19): o snapshot `derivados.contraAtaque` gravado na
  // criação nunca ganha a habilidade "Contra-Ataque" sozinho quando ela entra depois
  // (`ajustarHabilidades` não recalcula `derivados`, m3-13) — prova que o resumo cai no calculado
  // ao vivo (mesma fonte da tela da ficha, `calcularDerivados`) quando o snapshot vem `undefined`.
  describe('contraAtaque (mini-card do painel)', () => {
    const fichaSemSnapshot = (sobrescritas: Record<string, unknown> = {}) => ({
      id: 5,
      campanhaId: 3,
      campanhaNome: 'Operação Alfa',
      usuarioId: usuarioDono.sub,
      nome: 'Kane',
      cor: null,
      tipo: TipoFichaEnum.JOGADOR,
      classe: ClasseEnum.COMBATENTE,
      arquetipo: null,
      nivel: 3,
      vidaAtual: 10,
      energiaAtual: 5,
      morrendo: false,
      machucado: false,
      inconsciente: false,
      atributos: { ...ATRIBUTOS_RESUMO, luta: 4, vigor: 3 },
      habilidades: [
        { nome: 'Contra-Ataque', categoria: HabilidadeCategoriaEnum.GERAL, custoEnergia: 0, descricao: 'x' },
      ],
      itens: [] as CarrinhoItemDto[],
      amplificadores: [],
      // `contraAtaque` de propósito ausente — simula o snapshot de criação sem a habilidade.
      ...sobrescritas,
    });

    it('recalcula ao vivo quando o snapshot não tem contraAtaque salvo, mesma fórmula de calcularDerivados', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([fichaSemSnapshot()]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      const esperado = calcularDerivados(
        ClasseEnum.COMBATENTE,
        3,
        { ...ATRIBUTOS_RESUMO, luta: 4, vigor: 3 },
        [{ nome: 'Contra-Ataque', categoria: HabilidadeCategoriaEnum.GERAL, custoEnergia: 0, descricao: 'x' }],
      ).contraAtaque;
      expect(esperado).toBeDefined();
      expect(resultado.contraAtaque).toBe(esperado);
    });

    it('o snapshot persistido vence o calculado ao vivo quando presente (m3-10)', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([fichaSemSnapshot({ contraAtaque: 99 })]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.contraAtaque).toBe(99);
    });

    it('expõe o snapshot manual com bônus efetivos de amplificador e proteção equipada', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([
        fichaSemSnapshot({
          vidaMaxima: 100,
          energiaMaxima: 50,
          defesa: 20,
          esquiva: 25,
          bloqueio: 26,
          contraAtaque: 24,
          amplificadores: [
            { nome: 'Vida', empilhamentos: 2 },
            { nome: 'Energia', empilhamentos: 2 },
            { nome: 'Defesa', empilhamentos: 1 },
            { nome: 'Reflexos', empilhamentos: 1 },
            { nome: 'Resiliência', empilhamentos: 1 },
          ],
          itens: [
            {
              nome: 'Colete de Kevlar', categoria: ItemCategoriaEnum.PROTECOES, custo: 0, peso: 0,
              quantidade: 1, guardada: false, equipado: true,
              modificacoes: [{ nome: 'Flexível', empilhamentos: 2 }, { nome: 'Resistente', empilhamentos: 3 }],
            },
          ],
        }),
      ]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado).toMatchObject({
        vidaMaxima: 103, energiaMaxima: 53, defesa: 21, esquiva: 28, bloqueio: 30, contraAtaque: 25,
      });
    });

    it('undefined quando nenhuma habilidade concede contra-ataque, mesmo sem snapshot', async () => {
      fichaRepositorio.listarPorUsuario.mockResolvedValue([fichaSemSnapshot({ habilidades: [] })]);

      const [resultado] = await service.listarAcervo({ usuarioId: usuarioDono.sub });

      expect(resultado.contraAtaque).toBeUndefined();
    });
  });

  describe('listarFichas', () => {
    it('devolve todas as fichas da campanha quando o autor é o mestre', async () => {
      const fichas = [{ id: 5, usuarioId: usuarioDono.sub, nome: 'Agente Alfa', classe: ClasseEnum.COMBATENTE, nivel: 1 }];
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.listarPorCampanha.mockResolvedValue(
        fichas.map((ficha) => ({ ...ficha, atributos: ATRIBUTOS_RESUMO, habilidades: [] })),
      );

      const resultado = await service.listarFichas({ campanhaId: 3 }, usuarioMestre);

      expect(fichaRepositorio.listarPorCampanha).toHaveBeenCalledWith({ campanhaId: 3 });
      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
      // `toMatchObject` (não `toBe`): o service reduz cada `FichaResumoInternoDto` a um
      // `FichaResumoDto` público novo (`paraResumoPublico`), com campos extras não presentes aqui.
      expect(resultado).toMatchObject(fichas);
    });

    it('devolve só as fichas visíveis quando o autor é um membro comum', async () => {
      const fichas = [{ id: 5, usuarioId: usuarioMembro.sub, nome: 'Agente Beta', classe: ClasseEnum.SUPORTE, nivel: 2 }];
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue(
        fichas.map((ficha) => ({ ...ficha, atributos: ATRIBUTOS_RESUMO, habilidades: [] })),
      );

      const resultado = await service.listarFichas({ campanhaId: 3 }, usuarioMembro);

      expect(fichaRepositorio.listarVisiveisParaUsuario).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioMembro.sub,
      });
      expect(fichaRepositorio.listarPorCampanha).not.toHaveBeenCalled();
      // `toMatchObject` (não `toBe`): o service reduz cada `FichaResumoInternoDto` a um
      // `FichaResumoDto` público novo (`paraResumoPublico`), com campos extras não presentes aqui.
      expect(resultado).toMatchObject(fichas);
    });

    it('lança UnauthorizedAccessException quando o autor não é membro da campanha', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(service.listarFichas({ campanhaId: 3 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(fichaRepositorio.listarPorCampanha).not.toHaveBeenCalled();
      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o autor é ESPECTADOR (m8-02)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(service.listarFichas({ campanhaId: 3 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(fichaRepositorio.listarPorCampanha).not.toHaveBeenCalled();
      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
    });
  });

  describe('listarFichasParaAlvo (m8-02, prévia de jogador)', () => {
    it('devolve as fichas visíveis ao alvo JOGADOR', async () => {
      const fichas = [{ id: 5, usuarioId: usuarioMembro.sub, nome: 'Agente Beta', classe: ClasseEnum.SUPORTE, nivel: 2 }];
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue(
        fichas.map((ficha) => ({ ...ficha, atributos: ATRIBUTOS_RESUMO, habilidades: [] })),
      );

      const resultado = await service.listarFichasParaAlvo({
        campanhaId: 3,
        usuarioAlvoId: usuarioMembro.sub,
      });

      expect(fichaRepositorio.listarVisiveisParaUsuario).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioMembro.sub,
      });
      expect(resultado).toMatchObject(fichas);
    });

    it('lança UnauthorizedAccessException quando o alvo não é JOGADOR (mestre)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });

      await expect(
        service.listarFichasParaAlvo({ campanhaId: 3, usuarioAlvoId: usuarioMestre.sub }),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o alvo é ESPECTADOR', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(
        service.listarFichasParaAlvo({ campanhaId: 3, usuarioAlvoId: usuarioMembro.sub }),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o alvo não é membro da campanha', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(
        service.listarFichasParaAlvo({ campanhaId: 3, usuarioAlvoId: 999 }),
      ).rejects.toThrow(UnauthorizedAccessException);
    });
  });

  describe('listarFichasParaEspectador (m8-07, Painel do espectador)', () => {
    function fichaInterna(sobrescritas: Record<string, unknown>) {
      return {
        id: 5,
        usuarioId: usuarioMembro.sub,
        nome: 'Agente Beta',
        classe: ClasseEnum.SUPORTE,
        nivel: 2,
        tipo: TipoFichaEnum.JOGADOR,
        oculta: false,
        atributos: ATRIBUTOS_RESUMO,
        habilidades: [],
        ...sobrescritas,
      };
    }

    it('devolve os agentes não ocultos, sem checar dono/concessão', async () => {
      fichaRepositorio.listarPorCampanha.mockResolvedValue([fichaInterna({})]);

      const resultado = await service.listarFichasParaEspectador({ campanhaId: 3 });

      expect(fichaRepositorio.listarPorCampanha).toHaveBeenCalledWith({ campanhaId: 3 });
      expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
      expect(resultado).toHaveLength(1);
      expect(resultado[0].id).toBe(5);
    });

    it('exclui toda ficha oculta, sem exceção', async () => {
      fichaRepositorio.listarPorCampanha.mockResolvedValue([
        fichaInterna({ id: 5, oculta: false }),
        fichaInterna({ id: 6, oculta: true }),
      ]);

      const resultado = await service.listarFichasParaEspectador({ campanhaId: 3 });

      expect(resultado.map((ficha) => ficha.id)).toEqual([5]);
    });

    it('exclui ficha do tipo CRIATURA — o painel é só de agentes', async () => {
      fichaRepositorio.listarPorCampanha.mockResolvedValue([
        fichaInterna({ id: 5, tipo: TipoFichaEnum.JOGADOR }),
        fichaInterna({ id: 7, tipo: TipoFichaEnum.CRIATURA, oculta: false }),
      ]);

      const resultado = await service.listarFichasParaEspectador({ campanhaId: 3 });

      expect(resultado.map((ficha) => ficha.id)).toEqual([5]);
    });
  });

  describe('recuperarFichaParaAlvo (m8-04, prévia de jogador)', () => {
    /** `recuperarMembro` é chamado duas vezes (requisitante mestre, depois alvo) — cada teste
     * dubla por `usuarioId` para não depender da ordem das chamadas. */
    function mockMembros(
      porUsuario: Record<number, { papel: TipoCampanhaMembroPapelEnum } | null>,
    ): void {
      campanhaRepositorio.recuperarMembro.mockImplementation(
        (dto: { usuarioId: number }) => Promise.resolve(porUsuario[dto.usuarioId] ?? null),
      );
    }

    it('devolve a ficha completa (sem redação) quando o alvo é o próprio dono', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      mockMembros({
        [usuarioMestre.sub]: { papel: TipoCampanhaMembroPapelEnum.MESTRE },
        [usuarioDono.sub]: { papel: TipoCampanhaMembroPapelEnum.JOGADOR },
      });

      const resultado = await service.recuperarFichaParaAlvo(
        { fichaId: 5, usuarioAlvoId: usuarioDono.sub },
        usuarioMestre,
      );

      expect(resultado).toBe(fichaPersistida);
      expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
    });

    it('omite campos privados quando o alvo só tem concessão de visualização', async () => {
      const fichaComAnotacoes = {
        ...fichaPersistida,
        dados: criarDados({ anotacoes: 'Só quem tem acesso vê isso.' }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComAnotacoes);
      mockMembros({
        [usuarioMestre.sub]: { papel: TipoCampanhaMembroPapelEnum.MESTRE },
        [usuarioMembro.sub]: { papel: TipoCampanhaMembroPapelEnum.JOGADOR },
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

      const resultado = await service.recuperarFichaParaAlvo(
        { fichaId: 5, usuarioAlvoId: usuarioMembro.sub },
        usuarioMestre,
      );

      expect(fichaRepositorio.recuperarAcesso).toHaveBeenCalledWith({
        fichaId: 5,
        usuarioId: usuarioMembro.sub,
      });
      expect(resultado.dados.anotacoes).toBeUndefined();
    });

    it('lança UnauthorizedAccessException quando o alvo não tem nenhum acesso à ficha (m8-04: prévia não vaza ficha alheia)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      mockMembros({
        [usuarioMestre.sub]: { papel: TipoCampanhaMembroPapelEnum.MESTRE },
        [usuarioMembro.sub]: { papel: TipoCampanhaMembroPapelEnum.JOGADOR },
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue(null);

      await expect(
        service.recuperarFichaParaAlvo({ fichaId: 5, usuarioAlvoId: usuarioMembro.sub }, usuarioMestre),
      ).rejects.toThrow(UnauthorizedAccessException);
    });

    it('lança UnauthorizedAccessException quando o requisitante não é mestre da campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      mockMembros({ [usuarioMembro.sub]: { papel: TipoCampanhaMembroPapelEnum.JOGADOR } });

      await expect(
        service.recuperarFichaParaAlvo({ fichaId: 5, usuarioAlvoId: usuarioDono.sub }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o alvo não é JOGADOR (mestre ou espectador)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      mockMembros({
        [usuarioMestre.sub]: { papel: TipoCampanhaMembroPapelEnum.MESTRE },
        [usuarioMembro.sub]: { papel: TipoCampanhaMembroPapelEnum.ESPECTADOR },
      });

      await expect(
        service.recuperarFichaParaAlvo({ fichaId: 5, usuarioAlvoId: usuarioMembro.sub }, usuarioMestre),
      ).rejects.toThrow(UnauthorizedAccessException);
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.recuperarFichaParaAlvo({ fichaId: 99, usuarioAlvoId: usuarioMembro.sub }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('lança ResourceNotFoundException quando a ficha está solta (sem campanha, m3-28)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, campanhaId: null });

      await expect(
        service.recuperarFichaParaAlvo({ fichaId: 5, usuarioAlvoId: usuarioMembro.sub }, usuarioMestre),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('calcularMediasEsquadrao', () => {
    function fichaInterna(sobrescritas: Record<string, unknown>) {
      return {
        id: 6, usuarioId: usuarioMembro.sub, nome: 'B', tipo: TipoFichaEnum.JOGADOR,
        classe: ClasseEnum.SUPORTE, nivel: 2, prestigio: 4,
        atributos: ATRIBUTOS_RESUMO, habilidades: [], ...sobrescritas,
      };
    }

    it('considera só o recorte autorizado de B: nível 2, sem inferir o nível 10 de A oculta', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue([fichaInterna({})]);
      fichaRepositorio.listarPorCampanha.mockResolvedValue([
        fichaInterna({}), fichaInterna({ id: 5, usuarioId: usuarioDono.sub, nivel: 10, prestigio: 20, oculta: true }),
      ]);
      const resposta = await service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro);
      expect(resposta).toEqual({ mediaNivel: 2, mediaPrestigio: 4, quantidade: 1 });
      expect(fichaRepositorio.listarVisiveisParaUsuario).toHaveBeenCalledWith({ campanhaId: 3, usuarioId: usuarioMembro.sub });
      expect(fichaRepositorio.listarPorCampanha).not.toHaveBeenCalled();
      expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
    });

    it('mestre inclui todas as fichas de jogador, inclusive a oculta; exclui criaturas e NPCs', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.listarPorCampanha.mockResolvedValue([
        fichaInterna({}), fichaInterna({ id: 5, usuarioId: usuarioDono.sub, nivel: 10, prestigio: 20, oculta: true }),
        fichaInterna({ id: 7, nivel: 999, prestigio: 999, tipo: TipoFichaEnum.CRIATURA }),
        fichaInterna({ id: 8, nivel: 999, prestigio: 999, tipo: TipoFichaEnum.NPC }),
      ]);

      const resultado = await service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMestre);

      expect(fichaRepositorio.listarPorCampanha).toHaveBeenCalledWith({ campanhaId: 3 });
      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
      expect(resultado).toEqual({ mediaNivel: 6, mediaPrestigio: 12, quantidade: 2 });
    });

    it('o dono inclui a própria oculta, sem filtrar oculta=false novamente', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue([
        fichaInterna({}), fichaInterna({ id: 5, usuarioId: usuarioDono.sub, nivel: 10, prestigio: 20, oculta: true }),
      ]);

      const resultado = await service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioDono);

      expect(fichaRepositorio.listarVisiveisParaUsuario).toHaveBeenCalledWith({ campanhaId: 3, usuarioId: usuarioDono.sub });
      expect(resultado).toEqual({ mediaNivel: 6, mediaPrestigio: 12, quantidade: 2 });
    });

    it('exibir a oculta recompõe o mesmo recorte de B sem arredondar a média', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue([
        fichaInterna({}), fichaInterna({ id: 5, nivel: 3, prestigio: 7, oculta: false }),
      ]);
      expect(await service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro))
        .toEqual({ mediaNivel: 2.5, mediaPrestigio: 5.5, quantidade: 2 });
    });

    it('numa campanha 5.0.0, recusa com aviso em vez de erro interno', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR, motor: TipoMotorEnum.V5,
      });

      await expect(service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro))
        .rejects.toThrow(new BusinessException('As médias do esquadrão ainda não existem nas regras 5.0.0'));
      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
    });

    it('não infere fichas fora do recorte vazio e preserva primeiro agente', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue([]);
      expect(await service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro))
        .toEqual({ mediaNivel: 0, mediaPrestigio: 0, quantidade: 0 });
    });

    it('preserva jogador legado sem tipo e ignora NPC mesmo concedido', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.JOGADOR });
      fichaRepositorio.listarVisiveisParaUsuario.mockResolvedValue([
        fichaInterna({ tipo: undefined }), fichaInterna({ tipo: TipoFichaEnum.NPC, nivel: 100 }),
      ]);
      expect(await service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro))
        .toEqual({ mediaNivel: 2, mediaPrestigio: 4, quantidade: 1 });
    });

    it('lança UnauthorizedAccessException quando o autor não é membro da campanha', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(
        service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
      expect(fichaRepositorio.listarPorCampanha).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o autor é ESPECTADOR (m8-02)', async () => {
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(
        service.calcularMediasEsquadrao({ campanhaId: 3 }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.listarVisiveisParaUsuario).not.toHaveBeenCalled();
      expect(fichaRepositorio.listarPorCampanha).not.toHaveBeenCalled();
    });
  });

  describe('recuperarFicha', () => {
    it('devolve a ficha para o dono sem consultar concessão (m8-02: só confirma que não é espectador)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      const resultado = await service.recuperarFicha({ id: 5 }, usuarioDono);

      expect(resultado).toBe(fichaPersistida);
      expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o dono foi rebaixado a ESPECTADOR (m8-02)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
      });

      await expect(service.recuperarFicha({ id: 5 }, usuarioDono)).rejects.toThrow(
        UnauthorizedAccessException,
      );
    });

    it('devolve a ficha para o mestre da campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });

      const resultado = await service.recuperarFicha({ id: 5 }, usuarioMestre);

      expect(resultado).toBe(fichaPersistida);
      expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
    });

    it('devolve a ficha para um membro com concessão em usuario_ficha_acesso', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

      const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

      expect(fichaRepositorio.recuperarAcesso).toHaveBeenCalledWith({
        fichaId: 5,
        usuarioId: usuarioMembro.sub,
      });
      // Visualizador só-acesso nunca recebe os campos privados (m3-50/m3-51 — `anotacoes` aqui é
      // `''` na ficha base, então some do payload igual a `historia` ausente.
      const dadosSemAnotacoes = { ...fichaPersistida.dados, anotacoes: undefined };
      expect(resultado).toEqual({ ...fichaPersistida, dados: dadosSemAnotacoes });
    });

    it('omite historia do payload para um visualizador só-acesso (m3-50)', async () => {
      const fichaComHistoria = {
        ...fichaPersistida,
        dados: criarDados({ historia: 'Nasceu numa colônia orbital.' }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComHistoria);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

      const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

      expect(resultado.dados.historia).toBeUndefined();
      expect('historia' in resultado.dados).toBe(false);
    });

    it('mantém historia no payload para o dono e para o mestre', async () => {
      const fichaComHistoria = {
        ...fichaPersistida,
        dados: criarDados({ historia: 'Nasceu numa colônia orbital.' }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComHistoria);

      const resultadoDono = await service.recuperarFicha({ id: 5 }, usuarioDono);
      expect(resultadoDono.dados.historia).toBe('Nasceu numa colônia orbital.');

      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      const resultadoMestre = await service.recuperarFicha({ id: 5 }, usuarioMestre);
      expect(resultadoMestre.dados.historia).toBe('Nasceu numa colônia orbital.');
    });

    it('omite anotacoes do payload para um visualizador só-acesso (m3-51)', async () => {
      const fichaComAnotacoes = {
        ...fichaPersistida,
        dados: criarDados({ anotacoes: 'Só o mestre pode ver isso.' }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComAnotacoes);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

      const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

      expect(resultado.dados.anotacoes).toBeUndefined();
      expect('anotacoes' in resultado.dados).toBe(false);
    });

    it('mantém anotacoes no payload para o dono e para o mestre', async () => {
      const fichaComAnotacoes = {
        ...fichaPersistida,
        dados: criarDados({ anotacoes: 'Notas da campanha.' }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComAnotacoes);

      const resultadoDono = await service.recuperarFicha({ id: 5 }, usuarioDono);
      expect(resultadoDono.dados.anotacoes).toBe('Notas da campanha.');

      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      const resultadoMestre = await service.recuperarFicha({ id: 5 }, usuarioMestre);
      expect(resultadoMestre.dados.anotacoes).toBe('Notas da campanha.');
    });

    it('lança UnauthorizedAccessException para um membro sem concessão', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue(null);

      await expect(service.recuperarFicha({ id: 5 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.recuperarFicha({ id: 99 }, usuarioDono)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    describe('ficha de JOGADOR oculta suspende a concessão (fix-ficha-oculta-concessao-e-leitura)', () => {
      const fichaOculta: FichaRecuperadaDto = {
        ...fichaPersistida,
        oculta: true,
        tipo: TipoFichaEnum.JOGADOR,
      };

      it('nega o concessionário sem consultar nem apagar a concessão', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaOculta);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        await expect(service.recuperarFicha({ id: 5 }, usuarioMembro)).rejects.toThrow(
          UnauthorizedAccessException,
        );
        expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
        expect(fichaRepositorio.revogarAcesso).not.toHaveBeenCalled();
      });

      it('trata tipo ausente como JOGADOR', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaOculta, tipo: undefined });
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        await expect(service.recuperarFicha({ id: 5 }, usuarioMembro)).rejects.toThrow(
          UnauthorizedAccessException,
        );
      });

      it('mantém a leitura completa do dono e do mestre', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaOculta);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        expect(await service.recuperarFicha({ id: 5 }, usuarioDono)).toBe(fichaOculta);

        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
        });
        expect(await service.recuperarFicha({ id: 5 }, usuarioMestre)).toBe(fichaOculta);
      });

      it('a concessão volta a valer quando a ficha é exibida de novo', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaOculta, oculta: false });
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

        expect(resultado.id).toBe(5);
      });

      it('não altera criatura/NPC: nelas a concessão é a própria revelação', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({
          ...fichaOculta,
          usuarioId: usuarioMestre.sub,
          tipo: TipoFichaEnum.CRIATURA,
        });
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

        expect(resultado.id).toBe(5);
      });

      it('não altera ficha solta: sem campanha, a concessão explícita continua valendo', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaOculta, campanhaId: null });
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

        expect(resultado.id).toBe(5);
      });

      it('prévia do mestre calcula como o alvo: concessionário não recebe a oculta', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaOculta);
        campanhaRepositorio.recuperarMembro.mockImplementation((dto: { usuarioId: number }) =>
          Promise.resolve(
            dto.usuarioId === usuarioMestre.sub
              ? { papel: TipoCampanhaMembroPapelEnum.MESTRE }
              : { papel: TipoCampanhaMembroPapelEnum.JOGADOR },
          ),
        );
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        await expect(
          service.recuperarFichaParaAlvo({ fichaId: 5, usuarioAlvoId: usuarioMembro.sub }, usuarioMestre),
        ).rejects.toThrow(UnauthorizedAccessException);
        await expect(
          service.recuperarFichaParaAlvo({ fichaId: 5, usuarioAlvoId: usuarioDono.sub }, usuarioMestre),
        ).resolves.toBe(fichaOculta);
      });
    });

    describe('ficha solta no acervo (m3-28 — campanhaId null)', () => {
      const fichaSolta: FichaRecuperadaDto = { ...fichaPersistida, campanhaId: null };

      it('devolve a ficha para o dono sem consultar campanha', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);

        const resultado = await service.recuperarFicha({ id: 5 }, usuarioDono);

        expect(resultado).toBe(fichaSolta);
        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
      });

      it('devolve a ficha para quem tem concessão explícita, sem consultar recuperarMembro', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        const resultado = await service.recuperarFicha({ id: 5 }, usuarioMembro);

        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
        expect(resultado.id).toBe(fichaSolta.id);
      });

      it('lança UnauthorizedAccessException para quem não é dono nem tem concessão', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
        fichaRepositorio.recuperarAcesso.mockResolvedValue(null);

        await expect(service.recuperarFicha({ id: 5 }, usuarioMembro)).rejects.toThrow(
          UnauthorizedAccessException,
        );
        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
      });
    });
  });

  describe('alterarVitalidade', () => {
    it('invalida fichas e membros quando Vida/Energia do jogador muda', async () => {
      const fichaAlterada = {
        ...fichaPersistida,
        dados: criarDados({
          estado: { ...criarDados().estado, vidaAtual: 17, energiaAtual: 8, machucado: true },
        }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaAlterada);

      await service.alterarVitalidade(
        { id: 5, estado: { vidaAtual: 17, energiaAtual: 8 } },
        usuarioDono,
      );

      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenCalledWith({
        campanhaId: 3,
        fichas: true,
        membros: true,
      });
    });
    it('aceita Energia atual negativa, regra já aplicada pelos controles da ficha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaPersistida);

      await expect(
        service.alterarVitalidade({ id: 5, estado: { energiaAtual: -3 } }, usuarioDono),
      ).resolves.toBe(fichaPersistida);

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenCalledWith({ id: 5, estado: { energiaAtual: -3 } });
    });

    it('descarta campos externos que não são Vida/Energia antes de persistir', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaPersistida);

      await service.alterarVitalidade(
        {
          id: 5,
          estado: { vidaAtual: 17, campoExterno: 'nao deve persistir' } as unknown as FichaVitalidadeAlterarDto,
        },
        usuarioDono,
      );

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenCalledWith({
        id: 5,
        estado: { vidaAtual: 17, machucado: false },
      });
    });

    it('preserva a ficha fora de dados.estado e emite a alteracao apos validar permissao', async () => {
      const fichaColoridaOculta: FichaRecuperadaDto = {
        ...fichaPersistida,
        cor: '#2563EB',
        imagemUrl: 'https://exemplo.test/agente.webp',
        oculta: true,
      };
      const fichaAlterada: FichaRecuperadaDto = {
        ...fichaColoridaOculta,
        dados: { ...fichaColoridaOculta.dados, estado: { ...fichaColoridaOculta.dados.estado, vidaAtual: 17 } },
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaColoridaOculta);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaAlterada);

      await expect(service.alterarVitalidade({ id: 5, estado: { vidaAtual: 17 } }, usuarioDono)).resolves.toBe(fichaAlterada);

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenCalledWith({
        id: 5,
        estado: { vidaAtual: 17, machucado: false },
      });
      expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirFichaAlterada).toHaveBeenCalledWith(montarAviso(fichaAlterada));
    });

    it('o aviso da alteração sai sem a história, que nem todos na sala podem ler (m3-50)', async () => {
      const dados = { ...fichaPersistida.dados, historia: 'Nasceu numa colônia orbital.' };
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, dados });
      fichaRepositorio.alterarVitalidade.mockResolvedValue({ ...fichaPersistida, dados });

      await service.alterarVitalidade({ id: 5, estado: { vidaAtual: 17 } }, usuarioDono);

      expect(campanhaGateway.emitirFichaAlterada).toHaveBeenCalledExactlyOnceWith(montarAviso(fichaPersistida));
    });

    it('liga o Machucado (I-032) quando a Vida cai a 50% ou menos da máxima', async () => {
      const fichaComMaximo: FichaRecuperadaDto = {
        ...fichaPersistida,
        dados: criarDados({ estado: { ...criarDados().estado, vidaMaxima: 40 } }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComMaximo);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaComMaximo);

      await service.alterarVitalidade({ id: 5, estado: { vidaAtual: 20 } }, usuarioDono);

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenCalledWith({
        id: 5,
        estado: { vidaAtual: 20, machucado: true },
      });
    });

    it('desliga o Machucado (I-032) só quando a Vida volta a 100%', async () => {
      const fichaMachucada: FichaRecuperadaDto = {
        ...fichaPersistida,
        dados: criarDados({ estado: { ...criarDados().estado, vidaMaxima: 40, machucado: true } }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaMachucada);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaMachucada);

      await service.alterarVitalidade({ id: 5, estado: { vidaAtual: 30 } }, usuarioDono);

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenCalledWith({
        id: 5,
        estado: { vidaAtual: 30, machucado: true },
      });

      await service.alterarVitalidade({ id: 5, estado: { vidaAtual: 40 } }, usuarioDono);

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenLastCalledWith({
        id: 5,
        estado: { vidaAtual: 40, machucado: false },
      });
    });

    it('não mexe no Machucado quando só a Energia muda', async () => {
      const fichaMachucada: FichaRecuperadaDto = {
        ...fichaPersistida,
        dados: criarDados({ estado: { ...criarDados().estado, vidaMaxima: 40, machucado: true } }),
      };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaMachucada);
      fichaRepositorio.alterarVitalidade.mockResolvedValue(fichaMachucada);

      await service.alterarVitalidade({ id: 5, estado: { energiaAtual: 5 } }, usuarioDono);

      expect(fichaRepositorio.alterarVitalidade).toHaveBeenCalledWith({
        id: 5,
        estado: { energiaAtual: 5 },
      });
    });
  });

  describe('alterarFicha', () => {
    describe('ocultar suspende concessões e expulsa os leitores (fix-ficha-oculta-concessao-e-leitura)', () => {
      const fichaVisivel: FichaRecuperadaDto = { ...fichaPersistida, tipo: TipoFichaEnum.JOGADOR };

      beforeEach(() => {
        campanhaRepositorio.recuperarMembro.mockImplementation((dto: { usuarioId: number }) =>
          Promise.resolve(
            dto.usuarioId === usuarioMestre.sub
              ? { papel: TipoCampanhaMembroPapelEnum.MESTRE }
              : { papel: TipoCampanhaMembroPapelEnum.JOGADOR },
          ),
        );
        fichaRepositorio.listarAcessos.mockResolvedValue([
          { usuarioId: usuarioMembro.sub, nome: 'Agente Novato' },
          // Linha legada de concessão ao mestre: ele continua lendo pelo papel, não é expulso.
          { usuarioId: usuarioMestre.sub, nome: 'Mestre' },
        ]);
      });

      it('expulsa só quem perdeu a leitura, antes de emitir o documento alterado, sem revogar', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaVisivel);
        fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, oculta: true });
        const ordem: string[] = [];
        campanhaGateway.emitirAcessoRevogado.mockImplementation(() => ordem.push('revogado'));
        campanhaGateway.expulsarUsuarioDaFicha.mockImplementation(() => {
          ordem.push('expulso');
        });
        campanhaGateway.emitirFichaAlterada.mockImplementation(() => ordem.push('alterada'));

        await service.alterarFicha(
          { id: 5, nome: fichaPersistida.nome, oculta: true, dados: criarDados() },
          usuarioDono,
        );

        const acessoSuspenso = { fichaId: 5, usuarioId: usuarioMembro.sub };
        expect(campanhaGateway.emitirAcessoRevogado).toHaveBeenCalledTimes(1);
        expect(campanhaGateway.emitirAcessoRevogado).toHaveBeenCalledWith(acessoSuspenso);
        expect(campanhaGateway.expulsarUsuarioDaFicha).toHaveBeenCalledTimes(1);
        expect(campanhaGateway.expulsarUsuarioDaFicha).toHaveBeenCalledWith(acessoSuspenso);
        expect(ordem).toEqual(['revogado', 'expulso', 'alterada']);
        expect(campanhaGateway.avisarFichaMudouDeRecorte).toHaveBeenCalledExactlyOnceWith({ fichaId: 5, campanhaIds: [3] });
        expect(fichaRepositorio.revogarAcesso).not.toHaveBeenCalled();
      });

      it('não expulsa ninguém ao exibir de novo nem numa edição de ficha já oculta', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaVisivel, oculta: true });
        fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, oculta: false });
        await service.alterarFicha(
          { id: 5, nome: fichaPersistida.nome, oculta: false, dados: criarDados() },
          usuarioDono,
        );

        fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, oculta: true });
        await service.alterarFicha(
          { id: 5, nome: 'Outro nome', oculta: true, dados: criarDados() },
          usuarioDono,
        );

        expect(fichaRepositorio.listarAcessos).not.toHaveBeenCalled();
        expect(campanhaGateway.emitirAcessoRevogado).not.toHaveBeenCalled();
        expect(campanhaGateway.expulsarUsuarioDaFicha).not.toHaveBeenCalled();
        expect(campanhaGateway.avisarFichaMudouDeRecorte).toHaveBeenCalledTimes(1);
        expect(campanhaGateway.avisarFichaMudouDeRecorte).toHaveBeenCalledWith({ fichaId: 5, campanhaIds: [3] });
      });

      it('não expulsa concessionário de ficha solta ao ocultar', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaVisivel, campanhaId: null });
        fichaRepositorio.alterarFicha.mockResolvedValue({
          ...fichaPersistida,
          campanhaId: null,
          oculta: true,
        });

        await service.alterarFicha(
          { id: 5, nome: fichaPersistida.nome, oculta: true, dados: criarDados() },
          usuarioDono,
        );

        expect(campanhaGateway.emitirAcessoRevogado).not.toHaveBeenCalled();
      });
    });

    it('não invalida listas quando só dinheiro ou anotações mudam', async () => {
      const dadosAlterados = criarDados({ dinheiro: 123, anotacoes: 'Pista nova' });
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, dados: dadosAlterados });

      await service.alterarFicha(
        { id: 5, nome: fichaPersistida.nome, dados: dadosAlterados },
        usuarioDono,
      );

      expect(campanhaGateway.emitirFichaRecortesAlterados).not.toHaveBeenCalled();
    });

    it('invalida fichas e membros uma vez quando nome e condição mudam juntos', async () => {
      const dadosAlterados = criarDados({
        estado: { ...criarDados().estado, morrendo: true },
      });
      const fichaAlterada = { ...fichaPersistida, nome: 'Agente Beta', dados: dadosAlterados };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaAlterada);

      await service.alterarFicha(
        { id: 5, nome: fichaAlterada.nome, dados: dadosAlterados },
        usuarioDono,
      );

      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenCalledTimes(1);
      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenCalledWith({
        campanhaId: 3,
        fichas: true,
        membros: true,
      });
    });

    it('na 5.0.0, avisa a campanha só do que aparece nas listas dela (m15-01)', () => {
      const vazia = criarFichaVazia('Agente');
      const comEstado = (estado: Partial<AgenteFichaDto['estado']>): FichaRecuperadaDto => ({
        ...fichaPersistida, motor: TipoMotorEnum.V5,
        dados: separarDados({ ...vazia, estado: { ...vazia.estado, ...estado } }) as never,
      });
      const antes = comEstado({ vidaAtual: 20 });
      service.emitirRecortesAlterados({ anterior: antes, posterior: comEstado({ vidaAtual: 20, dinheiro: 900 }) });
      expect(campanhaGateway.emitirFichaRecortesAlterados).not.toHaveBeenCalled();

      service.emitirRecortesAlterados({ anterior: antes, posterior: comEstado({ vidaAtual: 19 }) });
      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenLastCalledWith({
        campanhaId: 3, fichas: true, membros: false,
      });
      service.emitirRecortesAlterados({ anterior: antes, posterior: comEstado({
        vidaAtual: 20, condicoes: [{ id: 'c1', condicao: CondicaoEnum.INCONSCIENTE }],
      }) });
      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenLastCalledWith({
        campanhaId: 3, fichas: true, membros: true,
      });
    });

    it('trata condição ausente e false como equivalentes', async () => {
      const dadosComFalse = criarDados({
        estado: { ...criarDados().estado, morrendo: false, machucado: false, inconsciente: false },
      });
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, dados: dadosComFalse });

      await service.alterarFicha(
        { id: 5, nome: fichaPersistida.nome, dados: dadosComFalse },
        usuarioDono,
      );

      expect(campanhaGateway.emitirFichaRecortesAlterados).not.toHaveBeenCalled();
    });
    it('altera a ficha quando o autor é o dono', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      const fichaAlterada = { ...fichaPersistida, nome: 'Agente Alfa Prime' };
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaAlterada);

      const resultado = await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa Prime', dados: criarDados() },
        usuarioDono,
      );

      expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
        id: 5,
        nome: 'Agente Alfa Prime',
        dados: criarDados(),
      });
      expect(campanhaGateway.emitirFichaAlterada).toHaveBeenCalledWith(montarAviso(fichaAlterada));
      expect(resultado).toBe(fichaAlterada);
    });

    it('mantém anotações e história gravadas quando o documento enviado chega sem elas (P-080)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({
        ...fichaPersistida,
        dados: criarDados({ anotacoes: 'Pista do cais.', historia: 'Nasceu no porto.' }),
      });
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaPersistida);
      // O que uma aba manda depois de absorver o `ficha:alterada` (que omite os campos privados).
      const semPrivados = omitirCamposPrivados(criarDados());

      await service.alterarFicha({ id: 5, nome: 'Agente Alfa', dados: semPrivados }, usuarioDono);

      const [enviado] = fichaRepositorio.alterarFicha.mock.calls[0] as [FichaInternoAlterarDto];
      expect(enviado.dados.anotacoes).toBe('Pista do cais.');
      expect(enviado.dados.historia).toBe('Nasceu no porto.');
    });

    it('grava anotações vazias quando o autor as apaga de propósito', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({
        ...fichaPersistida,
        dados: criarDados({ anotacoes: 'Pista do cais.' }),
      });
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaPersistida);

      await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa', dados: criarDados({ anotacoes: '' }) },
        usuarioDono,
      );

      const [enviado] = fichaRepositorio.alterarFicha.mock.calls[0] as [FichaInternoAlterarDto];
      expect(enviado.dados.anotacoes).toBe('');
    });

    it('repassa imagemFoco ao repositório quando informado', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      const foco = { x: 30, y: 70, escala: 1.5 };
      fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, imagemFoco: foco });

      await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa', imagemFoco: foco, dados: criarDados() },
        usuarioDono,
      );

      expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
        id: 5,
        nome: 'Agente Alfa',
        imagemFoco: foco,
        dados: criarDados(),
      });
    });

    it.each([
      { x: -1, y: 50, escala: 1 },
      { x: 101, y: 50, escala: 1 },
      { x: 50, y: -1, escala: 1 },
      { x: 50, y: 101, escala: 1 },
      { x: 50, y: 50, escala: 0.9 },
      { x: 50, y: 50, escala: 3.1 },
    ])('lança BusinessException para enquadramento fora dos limites (%j)', async (foco) => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);

      await expect(
        service.alterarFicha({ id: 5, nome: 'Agente Alfa', imagemFoco: foco, dados: criarDados() }, usuarioDono),
      ).rejects.toThrow(BusinessException);
      expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
    });

    it('repassa oculta ao repositório quando informado', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      const fichaAlterada = { ...fichaPersistida, oculta: true };
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaAlterada);

      const resultado = await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa', oculta: true, dados: criarDados() },
        usuarioDono,
      );

      expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
        id: 5,
        nome: 'Agente Alfa',
        oculta: true,
        dados: criarDados(),
      });
      expect(resultado.oculta).toBe(true);
    });

    it('emite visibilidade na campanha quando oculta realmente muda', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaPersistida, oculta: true });

      await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa', oculta: true, dados: criarDados() },
        usuarioDono,
      );

      // fix-ficha-oculta-eventos-campanha: o invalidador não identifica a ficha para a sala ampla.
      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).toHaveBeenCalledWith({
        campanhaId: 3,
      });
    });

    it('não emite visibilidade quando oculta permanece igual', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaPersistida);

      await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa', oculta: false, dados: criarDados() },
        usuarioDono,
      );

      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
    });

    it('não emite visibilidade para ficha solta no acervo', async () => {
      const fichaSolta = { ...fichaPersistida, campanhaId: null, oculta: false };
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
      fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaSolta, oculta: true });

      await service.alterarFicha(
        { id: 5, nome: 'Agente Alfa', oculta: true, dados: criarDados() },
        usuarioDono,
      );

      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
    });

    it('altera a ficha quando o autor é o mestre da campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaPersistida);

      await service.alterarFicha({ id: 5, nome: 'Agente Alfa', dados: criarDados() }, usuarioMestre);

      expect(fichaRepositorio.alterarFicha).toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException para um membro com concessão de visualização (nunca edita)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.alterarFicha({ id: 5, nome: 'Invasor', dados: criarDados() }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
      expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
    });

    it('permite editar a Vida atual acima da máxima — sem recalcular nem travar (m3-10)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.alterarFicha.mockResolvedValue(fichaPersistida);

      const dadosEditados = criarDados({
        estado: {
          vidaAtual: 9999,
          energiaAtual: 10,
          vidaMaxima: 40,
          energiaMaxima: 12,
          sequelas: [],
          traumas: [],
          lesoes: [],
        },
      });
      await service.alterarFicha({ id: 5, nome: 'Agente Alfa', dados: dadosEditados }, usuarioDono);

      // Persiste como veio — a máxima editada é preservada (alterarFicha não faz snapshot).
      expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
        id: 5,
        nome: 'Agente Alfa',
        dados: dadosEditados,
      });
    });

    it('lança BusinessException para Maestria inválida ao alterar (atributo < 6)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);

      await expect(
        service.alterarFicha(
          { id: 5, nome: 'Agente Alfa', dados: criarDados({ maestria: 'forca' }) },
          usuarioDono,
        ),
      ).rejects.toThrow(BusinessException);

      expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.alterarFicha({ id: 99, nome: 'Agente Alfa', dados: criarDados() }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
    });

    describe('imutabilidade da Identidade (m3-24)', () => {
      const fichaComIdentidade: FichaRecuperadaDto = {
        ...fichaPersistida,
        dados: criarDados({ identidade: criarIdentidade() }),
      };

      it('lança BusinessException quando o dono altera a Personalidade já definida', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComIdentidade);

        await expect(
          service.alterarFicha(
            {
              id: 5,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ personalidade: 'Cruel' }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      });

      it('permite o mestre alterar a Personalidade já definida', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComIdentidade);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
        });
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaComIdentidade);

        const dadosAlterados = criarDados({ identidade: criarIdentidade({ personalidade: 'Cruel' }) });
        await service.alterarFicha({ id: 5, nome: 'Agente Alfa', dados: dadosAlterados }, usuarioMestre);

        expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
          id: 5,
          nome: 'Agente Alfa',
          dados: dadosAlterados,
        });
      });

      it('permite o dono definir a Personalidade pela primeira vez (era null)', async () => {
        const fichaSemPersonalidade: FichaRecuperadaDto = {
          ...fichaPersistida,
          dados: criarDados({ identidade: criarIdentidade({ personalidade: null }) }),
        };
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSemPersonalidade);
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaSemPersonalidade);

        await expect(
          service.alterarFicha(
            { id: 5, nome: 'Agente Alfa', dados: criarDados({ identidade: criarIdentidade() }) },
            usuarioDono,
          ),
        ).resolves.toBeDefined();
        expect(fichaRepositorio.alterarFicha).toHaveBeenCalled();
      });

      it('lança BusinessException quando o dono altera a Origem já definida', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComIdentidade);
        const origemAlterada = criarOrigem({ nome: 'Ex-Policial' });

        await expect(
          service.alterarFicha(
            {
              id: 5,
              nome: 'Agente Alfa',
              dados: criarDados({ identidade: criarIdentidade({ origem: origemAlterada }) }),
            },
            usuarioDono,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      });

      it('permite o mestre alterar a Origem já definida', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComIdentidade);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
        });
        const dadosAlterados = criarDados({
          identidade: criarIdentidade({ origem: criarOrigem({ nome: 'Ex-Policial' }) }),
        });
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaComIdentidade);

        await service.alterarFicha({ id: 5, nome: 'Agente Alfa', dados: dadosAlterados }, usuarioMestre);

        expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
          id: 5,
          nome: 'Agente Alfa',
          dados: dadosAlterados,
        });
      });

      it('permite o dono definir a Origem pela primeira vez (era null)', async () => {
        const fichaSemOrigem: FichaRecuperadaDto = {
          ...fichaPersistida,
          dados: criarDados({ identidade: criarIdentidade({ origem: null }) }),
        };
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSemOrigem);
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaSemOrigem);

        await expect(
          service.alterarFicha(
            { id: 5, nome: 'Agente Alfa', dados: criarDados({ identidade: criarIdentidade() }) },
            usuarioDono,
          ),
        ).resolves.toBeDefined();
        expect(fichaRepositorio.alterarFicha).toHaveBeenCalled();
      });

      it('permite reenviar a Origem já definida sem alterá-la (mesmo conteúdo)', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComIdentidade);
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaComIdentidade);

        await expect(
          service.alterarFicha(
            { id: 5, nome: 'Agente Alfa', dados: criarDados({ identidade: criarIdentidade() }) },
            usuarioDono,
          ),
        ).resolves.toBeDefined();
        expect(fichaRepositorio.alterarFicha).toHaveBeenCalled();
      });

      it('travar a Personalidade não trava a Origem — dono define Origem sem tocar na Personalidade travada', async () => {
        const fichaComPersonalidadeSoDefinida: FichaRecuperadaDto = {
          ...fichaPersistida,
          dados: criarDados({ identidade: criarIdentidade({ origem: null }) }),
        };
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComPersonalidadeSoDefinida);
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaComPersonalidadeSoDefinida);

        // Personalidade permanece igual (já travada); Origem é definida agora — não deve travar.
        await expect(
          service.alterarFicha(
            { id: 5, nome: 'Agente Alfa', dados: criarDados({ identidade: criarIdentidade() }) },
            usuarioDono,
          ),
        ).resolves.toBeDefined();
        expect(fichaRepositorio.alterarFicha).toHaveBeenCalled();
      });
    });

    describe('ficha solta no acervo (m3-28 — campanhaId null)', () => {
      const fichaSolta: FichaRecuperadaDto = { ...fichaPersistida, campanhaId: null };

      it('o dono altera sem consultar campanha', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaSolta);

        await expect(
          service.alterarFicha({ id: 5, nome: 'Novo nome', dados: criarDados() }, usuarioDono),
        ).resolves.toBeDefined();
        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
      });

      it('lança UnauthorizedAccessException para quem não é dono — sem consultar campanha', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);

        await expect(
          service.alterarFicha({ id: 5, nome: 'Novo nome', dados: criarDados() }, usuarioMembro),
        ).rejects.toThrow(UnauthorizedAccessException);
        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
        expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      });
    });
  });

  describe('excluirFicha', () => {
    it('exclui a ficha quando o autor é o dono', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.excluirFicha.mockResolvedValue(undefined);

      await service.excluirFicha({ id: 5 }, usuarioDono);

      expect(fichaRepositorio.excluirFicha).toHaveBeenCalledWith({ id: 5 });
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.excluirFicha({ id: 5 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(fichaRepositorio.excluirFicha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.excluirFicha({ id: 99 }, usuarioDono)).rejects.toThrow(
        ResourceNotFoundException,
      );

      expect(fichaRepositorio.excluirFicha).not.toHaveBeenCalled();
    });
  });

  describe('duplicarFicha', () => {
    it('duplica a ficha quando o autor é o dono — clone com nome "(cópia)", dono = quem duplicou, mesma campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      const fichaClonada = {
        id: 8,
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
        nome: 'Agente Alfa (cópia)',
        dados: criarDados(),
      };
      fichaRepositorio.criarFicha.mockResolvedValue(fichaClonada);

      const resultado = await service.duplicarFicha({ id: 5 }, usuarioDono);

      expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
        tipo: TipoFichaEnum.JOGADOR,
        motor: TipoMotorEnum.V4,
        nome: 'Agente Alfa (cópia)',
        cor: null,
        dados: comSnapshot(criarDados()),
      });
      expect(resultado).toBe(fichaClonada);
      // Não herda acessos de visualização — `criarFicha` nunca toca `usuario_ficha_acesso`.
      expect(fichaRepositorio.concederAcesso).not.toHaveBeenCalled();
    });

    it('mestre duplica a ficha de outro membro — o clone pertence a quem duplicou, não ao dono original', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 9 });

      await service.duplicarFicha({ id: 5 }, usuarioMestre);

      expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith(
        expect.objectContaining({ campanhaId: 3, usuarioId: usuarioMestre.sub }),
      );
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre da ficha original', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.duplicarFicha({ id: 5 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha original não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.duplicarFicha({ id: 99 }, usuarioDono)).rejects.toThrow(
        ResourceNotFoundException,
      );

      expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
    });

    it('duplica uma criatura preservando o tipo — o clone não nasce JOGADOR (m4-11)', async () => {
      const criaturaOriginal = {
        id: 9,
        campanhaId: 3,
        usuarioId: usuarioMestre.sub,
        nome: 'A Estátua',
        cor: null,
        imagemUrl: null,
        imagemFoco: null,
        oculta: false,
        tipo: TipoFichaEnum.CRIATURA,
        dados: criarDadosCriatura(),
      } as unknown as FichaRecuperadaDto;
      fichaRepositorio.recuperarPorId.mockResolvedValue(criaturaOriginal);
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 10, campanhaId: 3 });

      await service.duplicarFicha({ id: 9 }, usuarioMestre);

      expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioMestre.sub,
        tipo: TipoFichaEnum.CRIATURA,
        motor: TipoMotorEnum.V4,
        nome: 'A Estátua (cópia)',
        cor: null,
        dados: criarDadosCriatura(),
      });
    });

    it('duplica uma criatura solta — o clone nasce solto também (m4-11)', async () => {
      const criaturaSolta = {
        id: 9,
        campanhaId: null,
        usuarioId: usuarioMestre.sub,
        nome: 'A Estátua',
        cor: null,
        imagemUrl: null,
        imagemFoco: null,
        oculta: false,
        tipo: TipoFichaEnum.CRIATURA,
        dados: criarDadosCriatura(),
      } as unknown as FichaRecuperadaDto;
      fichaRepositorio.recuperarPorId.mockResolvedValue(criaturaSolta);
      fichaRepositorio.criarFicha.mockResolvedValue({ id: 10, campanhaId: null });

      await service.duplicarFicha({ id: 9 }, usuarioMestre);

      expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith(
        expect.objectContaining({ campanhaId: null, tipo: TipoFichaEnum.CRIATURA }),
      );
    });
  });

  describe('atribuirCampanha', () => {
    const fichaSolta: FichaRecuperadaDto = { ...fichaPersistida, campanhaId: null };

    it('atribui a ficha solta a uma campanha da qual o dono é membro — emite ficha:criada na sala nova', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      const fichaAtribuida = { id: 5, campanhaId: 3, usuarioId: usuarioDono.sub, nome: 'Agente Alfa', dados: criarDados() };
      fichaRepositorio.atribuirCampanha.mockResolvedValue(fichaAtribuida);

      const resultado = await service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono);

      expect(campanhaRepositorio.recuperarMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
      });
      expect(fichaRepositorio.atribuirCampanha).toHaveBeenCalledWith({ id: 5, campanhaId: 3 });
      expect(campanhaGateway.emitirFichaCriada).toHaveBeenCalledWith(fichaAtribuida);
      expect(resultado).toEqual({ id: 5, campanhaId: 3 });
    });

    it('na 5.0.0, só o dono põe a ficha numa campanha (m15-01)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, motor: TipoMotorEnum.V5 });
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE, motor: TipoMotorEnum.V5,
      });
      const mover = contextoMotor.run(TipoMotorEnum.V5, () =>
        service.atribuirCampanha({ id: 5, campanhaId: 9 }, { ...usuarioDono, sub: 999 }));
      await expect(mover).rejects.toThrow(UnauthorizedAccessException);
      expect(fichaRepositorio.atribuirCampanha).not.toHaveBeenCalled();
    });

    it('desatribui a ficha (campanhaId: null) sem checar membro-alvo, avisando só a sala que ela deixou', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      const fichaDesatribuida = { id: 5, campanhaId: null, usuarioId: usuarioDono.sub, nome: 'Agente Alfa', dados: criarDados() };
      fichaRepositorio.atribuirCampanha.mockResolvedValue(fichaDesatribuida);

      const resultado = await service.atribuirCampanha({ id: 5, campanhaId: null }, usuarioDono);

      // m8-02: validarPermissaoEdicao consulta o papel da campanha de origem (3) só pra confirmar
      // que o dono não é espectador — mas como `dto.campanhaId` é `null`, não há campanha-alvo pra
      // validar o membro (`validarMembroAlvo`), então a consulta acontece uma única vez.
      expect(campanhaRepositorio.recuperarMembro).toHaveBeenCalledTimes(1);
      expect(campanhaRepositorio.recuperarMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
      });
      expect(fichaRepositorio.atribuirCampanha).toHaveBeenCalledWith({ id: 5, campanhaId: null });
      expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirFichaRemovidaDaCampanha).toHaveBeenCalledWith({
        campanhaId: 3,
      });
      expect(resultado).toEqual({ id: 5, campanhaId: null });
    });

    it('não emite ficha:removida-da-campanha ao atribuir uma ficha solta nem ao repetir a mesma campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.atribuirCampanha.mockResolvedValue({
        id: 5,
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
        nome: 'Agente Alfa',
        dados: criarDados(),
      });

      await service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono);
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      await service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono);

      expect(campanhaGateway.emitirFichaRemovidaDaCampanha).not.toHaveBeenCalled();
    });

    it('ao mover a ficha para outra campanha, avisa a campanha antiga e a nova', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      const fichaMovida = {
        id: 5,
        campanhaId: 9,
        usuarioId: usuarioDono.sub,
        nome: 'Agente Alfa',
        dados: criarDados(),
      };
      fichaRepositorio.atribuirCampanha.mockResolvedValue(fichaMovida);

      await service.atribuirCampanha({ id: 5, campanhaId: 9 }, usuarioDono);

      expect(campanhaGateway.emitirFichaRemovidaDaCampanha).toHaveBeenCalledWith({
        campanhaId: 3,
      });
      expect(campanhaGateway.emitirFichaCriada).toHaveBeenCalledWith(fichaMovida);
    });

    it('vincular ficha já oculta não emite o resumo — só o invalidador sem identidade na sala nova', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaSolta, oculta: true });
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.atribuirCampanha.mockResolvedValue({
        id: 5,
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
        nome: 'Agente Oculto',
        dados: criarDados(),
      });

      await service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono);

      expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenCalledWith({
        campanhaId: 3,
        fichas: true,
        membros: true,
      });
    });

    it('mover ficha oculta avisa as duas campanhas sem nenhum identificador da ficha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, oculta: true });
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.atribuirCampanha.mockResolvedValue({
        id: 5,
        campanhaId: 9,
        usuarioId: usuarioDono.sub,
        nome: 'Agente Oculto',
        dados: criarDados(),
      });

      await service.atribuirCampanha({ id: 5, campanhaId: 9 }, usuarioDono);

      expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirFichaRemovidaDaCampanha).toHaveBeenCalledWith({ campanhaId: 3 });
      expect(campanhaGateway.avisarFichaMudouDeRecorte).toHaveBeenCalledExactlyOnceWith({ fichaId: 5, campanhaIds: [3, 9] });
      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenCalledWith({
        campanhaId: 9,
        fichas: true,
        membros: true,
      });
    });

    it('lança ResourceNotFoundException("Membro") quando o dono não é membro da campanha-alvo', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaSolta);
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono)).rejects.toThrow(
        ResourceNotFoundException,
      );
      expect(fichaRepositorio.atribuirCampanha).not.toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre da ficha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.atribuirCampanha({ id: 5, campanhaId: 4 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );
      expect(fichaRepositorio.atribuirCampanha).not.toHaveBeenCalled();
    });

    it('o mestre da campanha atual move a ficha de um membro para outra campanha', async () => {
      // fichaPersistida já está na campanha 3, cujo mestre é usuarioMestre.
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.atribuirCampanha.mockResolvedValue({
        id: 5,
        campanhaId: 4,
        usuarioId: fichaPersistida.usuarioId,
        nome: 'Agente Alfa',
        dados: criarDados(),
      });

      await service.atribuirCampanha({ id: 5, campanhaId: 4 }, usuarioMestre);

      // valida que o DONO da ficha (não quem chamou) é membro da campanha-alvo.
      expect(campanhaRepositorio.recuperarMembro).toHaveBeenCalledWith({
        campanhaId: 4,
        usuarioId: fichaPersistida.usuarioId,
      });
    });

    it('lança ResourceNotFoundException("Ficha") quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.atribuirCampanha({ id: 99, campanhaId: 3 }, usuarioDono)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('não emite ficha:criada quando a campanha de destino é a mesma já atribuída (no-op idempotente)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.atribuirCampanha.mockResolvedValue(fichaPersistida);

      await service.atribuirCampanha({ id: 5, campanhaId: fichaPersistida.campanhaId }, usuarioDono);

      expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
    });

    it('atribui uma criatura solta a uma campanha onde o dono é MESTRE — sem emitir ficha:criada (m4-11)', async () => {
      const criaturaSolta = { ...fichaPersistida, campanhaId: null, tipo: TipoFichaEnum.CRIATURA };
      fichaRepositorio.recuperarPorId.mockResolvedValue(criaturaSolta);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.atribuirCampanha.mockResolvedValue({ ...criaturaSolta, campanhaId: 3 });

      const resultado = await service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono);

      expect(campanhaRepositorio.recuperarMembro).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: criaturaSolta.usuarioId,
      });
      expect(resultado).toEqual({ id: 5, campanhaId: 3 });
      // Criatura é invisível por padrão (§14) — o mesmo motivo de `criarFichaCriatura`. O mestre
      // (outras abas) se atualiza pelo invalidador sem identidade, só de fichas.
      expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirFichaRecortesAlterados).toHaveBeenCalledWith({
        campanhaId: 3,
        fichas: true,
        membros: false,
      });
    });

    it('lança UnauthorizedAccessException ao atribuir uma criatura a uma campanha onde o dono é só membro comum', async () => {
      const criaturaSolta = { ...fichaPersistida, campanhaId: null, tipo: TipoFichaEnum.CRIATURA };
      fichaRepositorio.recuperarPorId.mockResolvedValue(criaturaSolta);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.atribuirCampanha({ id: 5, campanhaId: 3 }, usuarioDono)).rejects.toThrow(
        UnauthorizedAccessException,
      );
      expect(fichaRepositorio.atribuirCampanha).not.toHaveBeenCalled();
    });
  });

  describe('concederAcesso', () => {
    it.each([TipoFichaEnum.CRIATURA, TipoFichaEnum.NPC])(
      "invalida a listagem da campanha somente após conceder acesso a %s",
      async (tipo) => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, tipo });
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue(null);
        fichaRepositorio.concederAcesso.mockImplementation(() => {
          expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
          return { id: 1, fichaId: 5, usuarioId: usuarioMembro.sub };
        });
        await service.concederAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioDono);
        expect(campanhaGateway.emitirFichaVisibilidadeAlterada).toHaveBeenCalledExactlyOnceWith({
          campanhaId: fichaPersistida.campanhaId,
        });
      },
    );

    it("não anuncia concessão que falhou na persistência", async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue(null);
      fichaRepositorio.concederAcesso.mockRejectedValue(new Error("falhou"));
      await expect(service.concederAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioDono))
        .rejects.toThrow("falhou");
      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
    });

    it('concede o acesso quando o autor é o dono e o alvo é membro da campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue(null);
      const acessoConcedido = { id: 1, fichaId: 5, usuarioId: usuarioMembro.sub };
      fichaRepositorio.concederAcesso.mockResolvedValue(acessoConcedido);

      const resultado = await service.concederAcesso(
        { fichaId: 5, usuarioId: usuarioMembro.sub },
        usuarioDono,
      );

      expect(fichaRepositorio.concederAcesso).toHaveBeenCalledWith({
        fichaId: 5,
        usuarioId: usuarioMembro.sub,
      });
      expect(resultado).toBe(acessoConcedido);
    });

    it('concede o acesso quando o autor é o mestre da campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue(null);
      fichaRepositorio.concederAcesso.mockResolvedValue({ id: 1, fichaId: 5, usuarioId: usuarioMembro.sub });

      await service.concederAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioMestre);

      expect(fichaRepositorio.concederAcesso).toHaveBeenCalled();
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.concederAcesso({ fichaId: 5, usuarioId: 99 }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.concederAcesso).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o alvo não é membro da campanha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

      await expect(
        service.concederAcesso({ fichaId: 5, usuarioId: 99 }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(fichaRepositorio.concederAcesso).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o alvo é ESPECTADOR (m8-02 — concessão não amplia o papel)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.JOGADOR }) // validarPermissaoEdicao (dono)
        .mockResolvedValueOnce({ papel: TipoCampanhaMembroPapelEnum.ESPECTADOR }); // validarMembroAlvo

      await expect(
        service.concederAcesso({ fichaId: 5, usuarioId: 99 }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(fichaRepositorio.concederAcesso).not.toHaveBeenCalled();
    });

    it('é idempotente — devolve a concessão existente sem inserir de novo', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });
      fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 77 });

      const resultado = await service.concederAcesso(
        { fichaId: 5, usuarioId: usuarioMembro.sub },
        usuarioDono,
      );

      expect(resultado).toEqual({ id: 77, fichaId: 5, usuarioId: usuarioMembro.sub });
      expect(fichaRepositorio.concederAcesso).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.concederAcesso({ fichaId: 99, usuarioId: usuarioMembro.sub }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(fichaRepositorio.concederAcesso).not.toHaveBeenCalled();
    });
  });

  describe('revogarAcesso', () => {
    it("invalida a listagem da campanha depois de persistir a revogação", async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.revogarAcesso.mockImplementation(() => {
        expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
      });
      await service.revogarAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioDono);
      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).toHaveBeenCalledExactlyOnceWith({
        campanhaId: fichaPersistida.campanhaId,
      });
    });

    it("falha de revogação não invalida a campanha nem expulsa o leitor", async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.revogarAcesso.mockRejectedValue(new Error("falhou"));
      await expect(service.revogarAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioDono))
        .rejects.toThrow("falhou");
      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
      expect(campanhaGateway.emitirAcessoRevogado).not.toHaveBeenCalled();
    });

    it("revogação de ficha solta não emite para uma campanha inexistente", async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, campanhaId: null });
      await service.revogarAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioDono);
      expect(campanhaGateway.emitirFichaVisibilidadeAlterada).not.toHaveBeenCalled();
    });

    it('revoga o acesso quando o autor é o dono', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.revogarAcesso.mockResolvedValue(undefined);

      const resultado = await service.revogarAcesso(
        { fichaId: 5, usuarioId: usuarioMembro.sub },
        usuarioDono,
      );

      expect(fichaRepositorio.revogarAcesso).toHaveBeenCalledWith({
        fichaId: 5,
        usuarioId: usuarioMembro.sub,
      });
      expect(resultado).toEqual({ fichaId: 5, usuarioId: usuarioMembro.sub });
    });

    it('emite ficha:acesso-revogado após persistir (m3-51 — expulsão em tempo real)', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.revogarAcesso.mockResolvedValue(undefined);

      await service.revogarAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioDono);

      expect(campanhaGateway.emitirAcessoRevogado).toHaveBeenCalledWith({
        fichaId: 5,
        usuarioId: usuarioMembro.sub,
      });
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.revogarAcesso({ fichaId: 5, usuarioId: usuarioMembro.sub }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(fichaRepositorio.revogarAcesso).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.revogarAcesso({ fichaId: 99, usuarioId: usuarioMembro.sub }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(fichaRepositorio.revogarAcesso).not.toHaveBeenCalled();
    });
  });

  describe('listarAcessos', () => {
    it('lista as concessões quando o autor é o dono', async () => {
      const acessos = [{ usuarioId: usuarioMembro.sub, nome: 'Agente Novato' }];
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      fichaRepositorio.listarAcessos.mockResolvedValue(acessos);

      const resultado = await service.listarAcessos({ fichaId: 5 }, usuarioDono);

      expect(fichaRepositorio.listarAcessos).toHaveBeenCalledWith({ fichaId: 5 });
      expect(resultado).toBe(acessos);
    });

    it('lista as concessões quando o autor é o mestre da campanha', async () => {
      const acessos = [{ usuarioId: usuarioMembro.sub, nome: 'Agente Novato' }];
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.MESTRE,
      });
      fichaRepositorio.listarAcessos.mockResolvedValue(acessos);

      const resultado = await service.listarAcessos({ fichaId: 5 }, usuarioMestre);

      expect(resultado).toBe(acessos);
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.listarAcessos({ fichaId: 5 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(fichaRepositorio.listarAcessos).not.toHaveBeenCalled();
    });
  });

  describe('alterarImagem', () => {
    const arquivoJpeg = { conteudo: new Uint8Array([1, 2, 3]), mimetype: 'image/jpeg', tamanho: 1024 };

    it('salva a imagem e persiste a nova imagemUrl quando a ficha ainda não tinha avatar', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, imagemUrl: null });
      storageProvider.saveImage.mockResolvedValue({ caminho: '/uploads/agentes/nova.jpg' });
      fichaRepositorio.alterarImagem.mockResolvedValue({ imagemUrl: '/uploads/agentes/nova.jpg' });

      const resultado = await service.alterarImagem({ id: 5, arquivo: arquivoJpeg }, usuarioDono);

      expect(storageProvider.saveImage).toHaveBeenCalledWith({
        pasta: StorageFolderEnum.AGENTES,
        conteudo: arquivoJpeg.conteudo,
        mimetype: 'image/jpeg',
        extensao: 'jpg',
      });
      expect(storageProvider.deleteImage).not.toHaveBeenCalled();
      expect(fichaRepositorio.alterarImagem).toHaveBeenCalledWith({
        id: 5,
        imagemUrl: '/uploads/agentes/nova.jpg',
      });
      expect(resultado).toEqual({ imagemUrl: '/uploads/agentes/nova.jpg' });
      expect(campanhaGateway.emitirFichaAlterada).toHaveBeenCalledWith(montarAviso({
        ...fichaPersistida,
        imagemUrl: '/uploads/agentes/nova.jpg',
      }));
    });

    it('exclui o arquivo anterior do armazenamento ao trocar de imagem', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({
        ...fichaPersistida,
        imagemUrl: '/uploads/agentes/antiga.jpg',
      });
      storageProvider.saveImage.mockResolvedValue({ caminho: '/uploads/agentes/nova.jpg' });
      fichaRepositorio.alterarImagem.mockResolvedValue({ imagemUrl: '/uploads/agentes/nova.jpg' });

      await service.alterarImagem({ id: 5, arquivo: arquivoJpeg }, usuarioDono);

      expect(storageProvider.deleteImage).toHaveBeenCalledWith({
        caminho: '/uploads/agentes/antiga.jpg',
      });
    });

    it('lança BusinessException para MIME fora de jpeg/png/webp, sem tocar o armazenamento', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);

      await expect(
        service.alterarImagem(
          { id: 5, arquivo: { ...arquivoJpeg, mimetype: 'image/gif' } },
          usuarioDono,
        ),
      ).rejects.toThrow(BusinessException);

      expect(storageProvider.saveImage).not.toHaveBeenCalled();
      expect(fichaRepositorio.alterarImagem).not.toHaveBeenCalled();
    });

    it('recusa com "Envie um arquivo de imagem" quando o upload chegou sem arquivo', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);

      await expect(
        service.alterarImagem(
          { id: 5, arquivo: { conteudo: new Uint8Array(), mimetype: '', tamanho: 0 } },
          usuarioDono,
        ),
      ).rejects.toMatchObject({ response: { mensagem: 'Envie um arquivo de imagem' } });

      expect(storageProvider.saveImage).not.toHaveBeenCalled();
      expect(fichaRepositorio.alterarImagem).not.toHaveBeenCalled();
    });

    it('lança BusinessException quando o arquivo excede 2MB', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);

      await expect(
        service.alterarImagem(
          { id: 5, arquivo: { ...arquivoJpeg, tamanho: 2 * 1024 * 1024 + 1 } },
          usuarioDono,
        ),
      ).rejects.toThrow(BusinessException);

      expect(storageProvider.saveImage).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(
        service.alterarImagem({ id: 99, arquivo: arquivoJpeg }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaPersistida);
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(
        service.alterarImagem({ id: 5, arquivo: arquivoJpeg }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);

      expect(storageProvider.saveImage).not.toHaveBeenCalled();
    });
  });

  describe('excluirImagem', () => {
    it('exclui o arquivo do armazenamento e limpa imagemUrl', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({
        ...fichaPersistida,
        imagemUrl: '/uploads/agentes/antiga.jpg',
      });
      fichaRepositorio.alterarImagem.mockResolvedValue({ imagemUrl: null });

      const resultado = await service.excluirImagem({ id: 5 }, usuarioDono);

      expect(storageProvider.deleteImage).toHaveBeenCalledWith({
        caminho: '/uploads/agentes/antiga.jpg',
      });
      expect(fichaRepositorio.alterarImagem).toHaveBeenCalledWith({ id: 5, imagemUrl: null });
      expect(resultado).toEqual({ imagemUrl: null });
      expect(campanhaGateway.emitirFichaAlterada).toHaveBeenCalledWith(montarAviso({
        ...fichaPersistida,
        imagemUrl: null,
      }));
    });

    it('não toca o armazenamento quando a ficha já não tinha avatar', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({ ...fichaPersistida, imagemUrl: null });
      fichaRepositorio.alterarImagem.mockResolvedValue({ imagemUrl: null });

      await service.excluirImagem({ id: 5 }, usuarioDono);

      expect(storageProvider.deleteImage).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando a ficha não existe', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(null);

      await expect(service.excluirImagem({ id: 99 }, usuarioDono)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('lança UnauthorizedAccessException quando o autor não é dono nem mestre', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue({
        ...fichaPersistida,
        imagemUrl: '/uploads/agentes/antiga.jpg',
      });
      campanhaRepositorio.recuperarMembro.mockResolvedValue({
        papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      });

      await expect(service.excluirImagem({ id: 5 }, usuarioMembro)).rejects.toThrow(
        UnauthorizedAccessException,
      );

      expect(storageProvider.deleteImage).not.toHaveBeenCalled();
    });
  });

  describe('pegarItemInventario', () => {
    const fichaComInventarioVazio = {
      id: 5,
      campanhaId: 3,
      usuarioId: 10,
      nome: 'Agente Alfa',
      cor: null,
      imagemUrl: null,
      oculta: false,
      dados: { inventario: { itens: [], amplificadores: [] } },
    } as unknown as FichaRecuperadaDto;

    it('transfere o item inteiro da campanha pra ficha quando quantidade não é informada', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComInventarioVazio);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);
      campanhaRepositorio.recuperarInventario.mockResolvedValue([
        { id: 'item-1', nome: 'Kit Médico', categoria: ItemCategoriaEnum.MEDICINAL, custo: 10, peso: 1, quantidade: 2 },
      ]);
      fichaRepositorio.alterarInventario.mockResolvedValue({ ...fichaComInventarioVazio });
      campanhaRepositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.pegarItemInventario(
        { fichaId: 5, campanhaItemId: 'item-1' },
        usuarioDono,
      );

      expect(campanhaServiceDublado.validarAcessoInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        usuarioId: usuarioDono.sub,
      });
      expect(fichaRepositorio.alterarInventario).toHaveBeenCalledWith({
        id: 5,
        dados: {
          inventario: {
            itens: [expect.objectContaining({ nome: 'Kit Médico', quantidade: 2, guardada: true })],
            amplificadores: [],
          },
        },
      });
      expect(campanhaRepositorio.alterarInventario).toHaveBeenCalledWith({ campanhaId: 3, itens: [] });
      expect(campanhaGateway.emitirInventarioAlterado).toHaveBeenCalledWith({ campanhaId: 3 });
    });

    it('preserva as modificações do item de base ao transferi-lo para a ficha', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComInventarioVazio);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);
      campanhaRepositorio.recuperarInventario.mockResolvedValue([
        {
          id: 'item-1', nome: 'Colete Reforçado', categoria: ItemCategoriaEnum.PROTECOES,
          custo: 100, peso: 3, quantidade: 1,
          modificacoes: [{ nome: 'Placa Extra', empilhamentos: 1, efeitos: [{ tipo: ModificacaoEfeitoTipoEnum.RESISTENCIA, valor: 2 }] }],
        },
      ]);
      fichaRepositorio.alterarInventario.mockResolvedValue({ ...fichaComInventarioVazio });
      campanhaRepositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.pegarItemInventario({ fichaId: 5, campanhaItemId: 'item-1' }, usuarioDono);

      expect(fichaRepositorio.alterarInventario).toHaveBeenCalledWith({
        id: 5,
        dados: {
          inventario: {
            itens: [expect.objectContaining({
              modificacoes: [{ nome: 'Placa Extra', empilhamentos: 1, efeitos: [{ tipo: 'RESISTENCIA', valor: 2 }] }],
            })],
            amplificadores: [],
          },
        },
      });
    });

    it('transfere só a quantidade pedida, mantendo o resto no inventário de esquadrão', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComInventarioVazio);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);
      campanhaRepositorio.recuperarInventario.mockResolvedValue([
        { id: 'item-1', nome: 'Munição 9mm', categoria: ItemCategoriaEnum.MUNICOES, custo: 1, peso: 0.1, quantidade: 40 },
      ]);
      fichaRepositorio.alterarInventario.mockResolvedValue({ ...fichaComInventarioVazio });
      campanhaRepositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.pegarItemInventario(
        { fichaId: 5, campanhaItemId: 'item-1', quantidade: 10 },
        usuarioDono,
      );

      expect(campanhaRepositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [expect.objectContaining({ id: 'item-1', quantidade: 30 })],
      });
    });

    it('lança UnauthorizedAccessException quando a ficha não é do usuário', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComInventarioVazio);

      await expect(
        service.pegarItemInventario({ fichaId: 5, campanhaItemId: 'item-1' }, usuarioMembro),
      ).rejects.toThrow(UnauthorizedAccessException);
      expect(campanhaServiceDublado.validarAcessoInventario).not.toHaveBeenCalled();
    });

    it('lança BusinessException quando a quantidade pedida excede o disponível', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComInventarioVazio);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);
      campanhaRepositorio.recuperarInventario.mockResolvedValue([
        { id: 'item-1', nome: 'Munição', categoria: ItemCategoriaEnum.MUNICOES, custo: 1, peso: 0.1, quantidade: 5 },
      ]);

      await expect(
        service.pegarItemInventario({ fichaId: 5, campanhaItemId: 'item-1', quantidade: 6 }, usuarioDono),
      ).rejects.toThrow(BusinessException);
      expect(fichaRepositorio.alterarInventario).not.toHaveBeenCalled();
    });
  });

  describe('mandarItemInventarioParaBase', () => {
    const fichaComItem = {
      id: 5,
      campanhaId: 3,
      usuarioId: 10,
      nome: 'Agente Alfa',
      cor: null,
      imagemUrl: null,
      oculta: false,
      dados: {
        inventario: {
          itens: [
            { nome: 'Colete Reserva', categoria: ItemCategoriaEnum.PROTECOES, custo: 20, peso: 3, quantidade: 1, guardada: true, modificacoes: [] },
          ],
          amplificadores: [],
        },
      },
    } as unknown as FichaRecuperadaDto;

    it('transfere o item da ficha pro inventário de esquadrão', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComItem);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);
      campanhaRepositorio.recuperarInventario.mockResolvedValue([]);
      fichaRepositorio.alterarInventario.mockResolvedValue({ ...fichaComItem });
      campanhaRepositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.mandarItemInventarioParaBase({ fichaId: 5, indice: 0 }, usuarioDono);

      expect(fichaRepositorio.alterarInventario).toHaveBeenCalledWith({
        id: 5,
        dados: { inventario: { itens: [], amplificadores: [] } },
      });
      expect(campanhaRepositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [expect.objectContaining({ nome: 'Colete Reserva', quantidade: 1 })],
      });
      const itemNovo = (campanhaRepositorio.alterarInventario.mock.calls[0][0] as unknown as {
        itens: { id: string }[];
      }).itens[0];
      expect(typeof itemNovo.id).toBe('string');
    });

    it('preserva as modificações do item da ficha ao transferi-lo para a base', async () => {
      const fichaComItemModificado = {
        ...fichaComItem,
        dados: {
          inventario: {
            itens: [{
              ...fichaComItem.dados.inventario.itens[0],
              modificacoes: [{ nome: 'Placa Extra', empilhamentos: 1, efeitos: [{ tipo: 'RESISTENCIA', valor: 2 }] }],
            }],
            amplificadores: [],
          },
        },
      } as unknown as FichaRecuperadaDto;
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComItemModificado);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);
      campanhaRepositorio.recuperarInventario.mockResolvedValue([]);
      fichaRepositorio.alterarInventario.mockResolvedValue(fichaComItemModificado);
      campanhaRepositorio.alterarInventario.mockResolvedValue({ itens: [] });

      await service.mandarItemInventarioParaBase({ fichaId: 5, indice: 0 }, usuarioDono);

      expect(campanhaRepositorio.alterarInventario).toHaveBeenCalledWith({
        campanhaId: 3,
        itens: [expect.objectContaining({
          modificacoes: [{ nome: 'Placa Extra', empilhamentos: 1, efeitos: [{ tipo: 'RESISTENCIA', valor: 2 }] }],
        })],
      });
    });

    it('lança BusinessException quando o item está equipado', async () => {
      const fichaComItemEquipado = {
        ...fichaComItem,
        dados: {
          inventario: {
            itens: [{ ...fichaComItem.dados.inventario.itens[0], equipado: true }],
            amplificadores: [],
          },
        },
      } as unknown as FichaRecuperadaDto;
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComItemEquipado);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);

      await expect(
        service.mandarItemInventarioParaBase({ fichaId: 5, indice: 0 }, usuarioDono),
      ).rejects.toThrow(BusinessException);
      expect(fichaRepositorio.alterarInventario).not.toHaveBeenCalled();
    });

    it('lança ResourceNotFoundException quando o índice está fora dos limites', async () => {
      fichaRepositorio.recuperarPorId.mockResolvedValue(fichaComItem);
      campanhaServiceDublado.validarAcessoInventario.mockResolvedValue(undefined);

      await expect(
        service.mandarItemInventarioParaBase({ fichaId: 5, indice: 9 }, usuarioDono),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('ficha de criatura (m4-03)', () => {
    const fichaCriaturaPersistida = {
      id: 9,
      campanhaId: 3,
      usuarioId: usuarioMestre.sub,
      nome: 'A Estátua',
      cor: null,
      imagemUrl: null,
      imagemFoco: null,
      oculta: false,
      dados: criarDadosCriatura(),
    } as unknown as FichaRecuperadaDto;

    describe('importarFicha (ficha-json-exportar-importar-admin)', () => {
      const usuarioAdmin: JwtPayload = { ...usuarioMestre, tipo: TipoUsuarioEnum.ADMIN };
      // Retirada total acima do limite: recusada na criação, mas válida pelas regras do jogo —
      // é o caso de uma criatura ajustada depois de criada.
      const dadosEditados = () => criarDadosCriatura({ vd: 5, resistencias: [],
        fraquezas: [{ tipo: TipoDanoEnum.EXPLOSAO, subtipo: null, valor: 5 }], atributos: {
        destreza: 1, pontaria: 1, vigor: 1, intelecto: 1, sentidos: 1, vontade: 1,
        social: -1, medicina: -1, forca: 4, luta: 3,
      } });
      const arquivo = (dados = dadosEditados()) => ({
        formato: 'contratados-rpg.ficha' as const, versao: 1 as const,
        tipo: TipoFichaEnum.CRIATURA as const, exportacaoData: '2026-11-26T00:00:00.000Z',
        nome: ' A Estátua ', cor: null, dados,
      });

      it('admin importa criatura editada (sem a distribuição da criação) solta no próprio acervo', async () => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
        await expect(service.criarFichaCriatura({ campanhaId: 3, nome: 'x', dados: dadosEditados() }, usuarioMestre))
          .rejects.toThrow(BusinessException);
        fichaRepositorio.criarFicha.mockResolvedValue({ ...fichaCriaturaPersistida, id: 31 });

        const resultado = await service.importarFicha({ ficha: arquivo() }, usuarioAdmin);

        expect(resultado).toEqual({ id: 31, tipo: TipoFichaEnum.CRIATURA });
        expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
          campanhaId: null, usuarioId: usuarioAdmin.sub, tipo: TipoFichaEnum.CRIATURA,
          motor: TipoMotorEnum.V4, nome: 'A Estátua', cor: null, dados: dadosEditados(),
        });
        expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
      });

      it('recusa quem não é admin, mesmo sendo mestre', async () => {
        await expect(service.importarFicha({ ficha: arquivo() }, usuarioMestre))
          .rejects.toThrow(UnauthorizedAccessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('recusa arquivo de outro formato/versão, sem nome ou que viola as regras do jogo', async () => {
        const invalidos = [
          { ...arquivo(), formato: 'outro' },
          { ...arquivo(), versao: 2 },
          { ...arquivo(), nome: '  ' },
          { ...arquivo(), tipo: TipoFichaEnum.JOGADOR },
          { ...arquivo(), motor: TipoMotorEnum.V5 },
          { ...arquivo(), motor: 'V9' },
          arquivo(criarDadosCriatura({ vd: -1 })),
        ];
        for (const ficha of invalidos) {
          await expect(service.importarFicha({ ficha } as never, usuarioAdmin))
            .rejects.toThrow(BusinessException);
        }
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });
    });

    describe('criarFichaCriatura', () => {
      it('aceita realocação negativa válida e persiste o atributo escolhido', async () => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
        const dados = criarDadosCriatura({ vd: 5, resistencias: [],
          fraquezas: [{ tipo: TipoDanoEnum.EXPLOSAO, subtipo: null, valor: 5 }], atributos: {
          destreza: 1, forca: 4, luta: 2, pontaria: 1, vigor: 1,
          intelecto: 1, medicina: 0, sentidos: 1, social: -1, vontade: 1,
        } });
        fichaRepositorio.criarFicha.mockResolvedValue({ ...fichaCriaturaPersistida, dados });
        await service.criarFichaCriatura({ campanhaId: 3, nome: 'Negativo', dados }, usuarioMestre);
        expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith(expect.objectContaining({ dados }));
      });

      it.each([
        { social: -1, medicina: -1, forca: 4, luta: 3 },
        { social: -1, medicina: 0, forca: 4, luta: 3 },
        { social: -1, medicina: 0, forca: 5, luta: 1 },
      ])('rejeita retirada total, orçamento ou teto inválidos na criação', async (alteracoes) => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({ papel: TipoCampanhaMembroPapelEnum.MESTRE });
        const dados = criarDadosCriatura({ vd: 5, resistencias: [],
          fraquezas: [{ tipo: TipoDanoEnum.EXPLOSAO, subtipo: null, valor: 5 }], atributos: {
          destreza: 1, pontaria: 1, vigor: 1,
          intelecto: 1, sentidos: 1, vontade: 1,
          ...alteracoes,
        } });
        await expect(service.criarFichaCriatura({ campanhaId: 3, nome: 'Inválida', dados }, usuarioMestre))
          .rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('mestre cria a ficha "A Estátua" — dono é o próprio mestre, sem broadcast de criação', async () => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
        });
        fichaRepositorio.criarFicha.mockResolvedValue(fichaCriaturaPersistida);

        const resultado = await service.criarFichaCriatura(
          { campanhaId: 3, nome: 'A Estátua', dados: criarDadosCriatura() },
          usuarioMestre,
        );

        expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
          campanhaId: 3,
          usuarioId: usuarioMestre.sub,
          tipo: TipoFichaEnum.CRIATURA,
          motor: TipoMotorEnum.V4,
          nome: 'A Estátua',
          cor: null,
          dados: criarDadosCriatura(),
        });
        expect(resultado).toEqual(fichaCriaturaPersistida);
        // Criatura é invisível por padrão (§14) — anunciar a criação na sala campanha:<id>
        // vazaria nome/vida a todo jogador antes de qualquer revelação deliberada.
        expect(campanhaGateway.emitirFichaCriada).not.toHaveBeenCalled();
      });

      it('lança UnauthorizedAccessException quando o autor não é membro da campanha', async () => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue(null);

        await expect(
          service.criarFichaCriatura(
            { campanhaId: 3, nome: 'A Estátua', dados: criarDadosCriatura() },
            usuarioMembro,
          ),
        ).rejects.toThrow(UnauthorizedAccessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança UnauthorizedAccessException quando o autor é membro comum (não-mestre)', async () => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });

        await expect(
          service.criarFichaCriatura(
            { campanhaId: 3, nome: 'A Estátua', dados: criarDadosCriatura() },
            usuarioMembro,
          ),
        ).rejects.toThrow(UnauthorizedAccessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando a ficha viola shared/regras/criatura (distribuição de modificadores)', async () => {
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
        });

        await expect(
          service.criarFichaCriatura(
            {
              campanhaId: 3,
              nome: 'A Estátua',
              dados: criarDadosCriatura({
                modificadores: {
                  ...criarDadosCriatura().modificadores,
                  forca: ModificadorCriaturaEnum.FORTE, // 3 Fortes em vez de 2 — viola a distribuição fixa 2/3/3/2
                },
              }),
            },
            usuarioMestre,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });

      it('mestre de alguma campanha cria a criatura solta (m4-11) — sem campanhaId, dono é o autenticado', async () => {
        campanhaRepositorio.contarCampanhasComoMestre.mockResolvedValue(2);
        fichaRepositorio.criarFicha.mockResolvedValue({ ...fichaCriaturaPersistida, campanhaId: null });

        const resultado = await service.criarFichaCriatura(
          { campanhaId: null, nome: 'A Estátua', dados: criarDadosCriatura() },
          usuarioMestre,
        );

        expect(campanhaRepositorio.contarCampanhasComoMestre).toHaveBeenCalledWith({ id: usuarioMestre.sub });
        expect(campanhaRepositorio.recuperarMembro).not.toHaveBeenCalled();
        expect(fichaRepositorio.criarFicha).toHaveBeenCalledWith({
          campanhaId: null,
          usuarioId: usuarioMestre.sub,
          tipo: TipoFichaEnum.CRIATURA,
          motor: TipoMotorEnum.V4,
          nome: 'A Estátua',
          cor: null,
          dados: criarDadosCriatura(),
        });
        expect(resultado.campanhaId).toBeNull();
      });

      it('lança UnauthorizedAccessException ao criar criatura solta quando o autor não é mestre de campanha nenhuma', async () => {
        campanhaRepositorio.contarCampanhasComoMestre.mockResolvedValue(0);

        await expect(
          service.criarFichaCriatura(
            { campanhaId: null, nome: 'A Estátua', dados: criarDadosCriatura() },
            usuarioMembro,
          ),
        ).rejects.toThrow(UnauthorizedAccessException);
        expect(fichaRepositorio.criarFicha).not.toHaveBeenCalled();
      });
    });

    describe('recuperarFichaCriatura', () => {
      it('devolve a ficha para o mestre (dono)', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.MESTRE,
        });

        const resultado = await service.recuperarFichaCriatura({ id: 9 }, usuarioMestre);

        expect(resultado.dados).toEqual(criarDadosCriatura());
        expect(fichaRepositorio.recuperarAcesso).not.toHaveBeenCalled();
      });

      it('lança UnauthorizedAccessException para um jogador sem concessão (invisível por padrão)', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue(null);

        await expect(service.recuperarFichaCriatura({ id: 9 }, usuarioMembro)).rejects.toThrow(
          UnauthorizedAccessException,
        );
      });

      it('devolve a ficha para um jogador após receber concessão (usuario_ficha_acesso, m3-04)', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });
        fichaRepositorio.recuperarAcesso.mockResolvedValue({ id: 1 });

        const resultado = await service.recuperarFichaCriatura({ id: 9 }, usuarioMembro);

        expect(fichaRepositorio.recuperarAcesso).toHaveBeenCalledWith({ fichaId: 9, usuarioId: usuarioMembro.sub });
        expect(resultado.nome).toBe('A Estátua');
      });

      it('lança ResourceNotFoundException quando a ficha não existe', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(null);

        await expect(service.recuperarFichaCriatura({ id: 99 }, usuarioMestre)).rejects.toThrow(
          ResourceNotFoundException,
        );
      });
    });

    describe('alterarFichaCriatura', () => {
      it('preserva snapshot antigo fora do orçamento inicial, inclusive negativo', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        const dados = criarDadosCriatura({ atributos: {
          ...criarDadosCriatura().atributos, social: -4, forca: 12,
        } });
        fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaCriaturaPersistida, dados });
        await service.alterarFichaCriatura({ id: 9, nome: 'Snapshot', dados }, usuarioMestre);
        expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith(expect.objectContaining({ dados }));
      });

      it('altera a ficha quando o autor é o dono (mestre) e emite ficha:alterada', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        const fichaAlterada = { ...fichaCriaturaPersistida, nome: 'A Estátua (Ferida)' };
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaAlterada);

        const resultado = await service.alterarFichaCriatura(
          { id: 9, nome: 'A Estátua (Ferida)', dados: criarDadosCriatura() },
          usuarioMestre,
        );

        expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
          id: 9,
          nome: 'A Estátua (Ferida)',
          cor: undefined,
          oculta: undefined,
          dados: criarDadosCriatura(),
        });
        expect(campanhaGateway.emitirFichaAlterada).toHaveBeenCalledWith(montarAviso(fichaAlterada));
        expect(resultado).toEqual(fichaAlterada);
      });

      it('repassa imagemFoco ao repositório quando informado', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        const foco = { x: 20, y: 80, escala: 2 };
        fichaRepositorio.alterarFicha.mockResolvedValue({ ...fichaCriaturaPersistida, imagemFoco: foco });

        await service.alterarFichaCriatura(
          { id: 9, nome: 'A Estátua', imagemFoco: foco, dados: criarDadosCriatura() },
          usuarioMestre,
        );

        expect(fichaRepositorio.alterarFicha).toHaveBeenCalledWith({
          id: 9,
          nome: 'A Estátua',
          cor: undefined,
          imagemFoco: foco,
          oculta: undefined,
          dados: criarDadosCriatura(),
        });
      });

      it('mantém as anotações gravadas da criatura quando o documento chega sem elas (P-080)', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue({
          ...fichaCriaturaPersistida,
          dados: { ...criarDadosCriatura(), anotacoes: 'Rosto novo catalogado.' },
        });
        fichaRepositorio.alterarFicha.mockResolvedValue(fichaCriaturaPersistida);
        const semAnotacoes = omitirCamposPrivados(
          criarDadosCriatura() as unknown as FichaJogadorDadosDto,
        ) as unknown as FichaCriaturaDadosDto;

        await service.alterarFichaCriatura({ id: 9, nome: 'A Estátua', dados: semAnotacoes }, usuarioMestre);

        const [enviado] = fichaRepositorio.alterarFicha.mock.calls[0] as [FichaInternoAlterarDto];
        expect(enviado.dados.anotacoes).toBe('Rosto novo catalogado.');
      });

      it('lança BusinessException para enquadramento fora dos limites', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);

        await expect(
          service.alterarFichaCriatura(
            { id: 9, nome: 'A Estátua', imagemFoco: { x: 50, y: 50, escala: 4 }, dados: criarDadosCriatura() },
            usuarioMestre,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      });

      it('lança UnauthorizedAccessException quando o autor não é o dono nem o mestre', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);
        campanhaRepositorio.recuperarMembro.mockResolvedValue({
          papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        });

        await expect(
          service.alterarFichaCriatura(
            { id: 9, nome: 'A Estátua', dados: criarDadosCriatura() },
            usuarioMembro,
          ),
        ).rejects.toThrow(UnauthorizedAccessException);
        expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      });

      it('lança BusinessException quando a ficha alterada viola shared/regras/criatura (fraqueza ausente)', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(fichaCriaturaPersistida);

        await expect(
          service.alterarFichaCriatura(
            { id: 9, nome: 'A Estátua', dados: criarDadosCriatura({ fraquezas: [] }) },
            usuarioMestre,
          ),
        ).rejects.toThrow(BusinessException);
        expect(fichaRepositorio.alterarFicha).not.toHaveBeenCalled();
      });

      it('lança ResourceNotFoundException quando a ficha não existe', async () => {
        fichaRepositorio.recuperarPorId.mockResolvedValue(null);

        await expect(
          service.alterarFichaCriatura(
            { id: 99, nome: 'A Estátua', dados: criarDadosCriatura() },
            usuarioMestre,
          ),
        ).rejects.toThrow(ResourceNotFoundException);
      });
    });
  });

  // O pedido sem os campos é recusado antes de qualquer leitura ou gravação (P-164, P-169).
  it.each([
    ['criarFicha', () => service.criarFicha({} as never, { sub: 7 } as never)],
    ['criarFichaCriatura', () => service.criarFichaCriatura({} as never, { sub: 7 } as never)],
    ['criarFichaNpc', () => service.criarFichaNpc({} as never, { sub: 7 } as never)],
    ['alterarFicha', () => service.alterarFicha({ id: 1 } as never, { sub: 7 } as never)],
    ['alterarFichaCriatura', () => service.alterarFichaCriatura({ id: 1 } as never, { sub: 7 } as never)],
    ['atribuirCampanha', () => service.atribuirCampanha({ id: 1 } as never, { sub: 7 } as never)],
    ['concederAcesso', () => service.concederAcesso({ fichaId: 1 } as never, { sub: 7 } as never)],
  ])('recusa %s sem os campos', async (_metodo, chamar) => {
    await expect(chamar()).rejects.toMatchObject({ response: { mensagem: 'Dados inválidos' } });
  });
});
