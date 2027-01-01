import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bcrypt from 'bcrypt';
import type {
  UsuarioCriadoDto,
  UsuarioInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/usuario';
import { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';
import { BusinessException } from '../../../core/exceptions';
import type { UsuarioRepository } from '../../usuario/repositories/usuario.repository';
import type { UsuarioService } from '../../usuario/services/usuario.service';
import { AutenticacaoService } from './autenticacao.service';
import type { SessionTokenService } from '../../../core/session/session-token.service';

// bcrypt é um addon nativo — dublado para manter o teste unitário (sem hashing real).
vi.mock('bcrypt', () => ({
  hash: vi.fn(),
  compare: vi.fn(),
}));

const hashDublado = vi.mocked(bcrypt.hash);
const compareDublado = vi.mocked(bcrypt.compare);

interface RepositorioDublado {
  recuperar: ReturnType<typeof vi.fn>;
}

interface SessionTokenDublado {
  emitirSessao: ReturnType<typeof vi.fn>;
}

interface UsuarioServiceDublado {
  criar: ReturnType<typeof vi.fn>;
}

describe('AutenticacaoService', () => {
  let repositorio: RepositorioDublado;
  let sessaoToken: SessionTokenDublado;
  let usuarioService: UsuarioServiceDublado;
  let service: AutenticacaoService;

  const usuarioPersistido: UsuarioInternoRecuperadoDto = {
    id: 7,
    login: 'agente.zero',
    senha: '$2b$10$hashbcryptdopersistido',
    nome: 'Agente Zero',
    tipo: TipoUsuarioEnum.ADMIN,
    tokenVersao: 3,
  };

  beforeEach(() => {
    repositorio = { recuperar: vi.fn() };
    sessaoToken = { emitirSessao: vi.fn() };
    usuarioService = { criar: vi.fn() };
    service = new AutenticacaoService(
      repositorio as unknown as UsuarioRepository,
      usuarioService as unknown as UsuarioService,
      sessaoToken as unknown as SessionTokenService,
    );
    hashDublado.mockReset();
    compareDublado.mockReset();
  });

  describe('registrar', () => {
    it('cria pela regra única do usuário, sempre como conta normal', async () => {
      const criado: UsuarioCriadoDto = { id: 12, login: 'agente.novo', nome: 'Agente Novo' };
      usuarioService.criar.mockResolvedValue(criado);
      const enviado = { login: 'agente.novo', senha: 'segredo123', nome: 'Agente Novo' };

      // Quem se registra manda um tipo, e ele não vale.
      const resultado = await service.criarUsuario({ ...enviado, tipo: TipoUsuarioEnum.ADMIN } as never);

      expect(usuarioService.criar).toHaveBeenCalledWith(
        { ...enviado, tipo: TipoUsuarioEnum.NORMAL }, null,
      );
      expect(resultado).toEqual(criado);
    });
  });

  describe('autenticar', () => {
    it('rejeita senha inválida com BusinessException e não emite token', async () => {
      repositorio.recuperar.mockResolvedValue(usuarioPersistido);
      compareDublado.mockResolvedValue(false as never);

      await expect(
        service.autenticarUsuario({ login: 'agente.zero', senha: 'errada' }),
      ).rejects.toThrow(new BusinessException('Login ou senha inválidos'));

      expect(sessaoToken.emitirSessao).not.toHaveBeenCalled();
    });

    it('rejeita login inexistente com a mesma mensagem, sem chamar bcrypt.compare', async () => {
      repositorio.recuperar.mockResolvedValue(null);

      await expect(
        service.autenticarUsuario({ login: 'fantasma', senha: 'qualquer' }),
      ).rejects.toThrow(new BusinessException('Login ou senha inválidos'));

      expect(compareDublado).not.toHaveBeenCalled();
      expect(sessaoToken.emitirSessao).not.toHaveBeenCalled();
    });

    it('gera um JWT (sub = id, login) e retorna os dados básicos sem a senha', async () => {
      repositorio.recuperar.mockResolvedValue(usuarioPersistido);
      compareDublado.mockResolvedValue(true as never);
      sessaoToken.emitirSessao.mockReturnValue({
        token: 'jwt.token.assinado', id: 7, login: 'agente.zero',
        nome: 'Agente Zero', tipo: TipoUsuarioEnum.ADMIN,
      });

      const resultado = await service.autenticarUsuario({ login: 'agente.zero', senha: 'segredo123' });

      expect(compareDublado).toHaveBeenCalledWith('segredo123', usuarioPersistido.senha);
      expect(sessaoToken.emitirSessao).toHaveBeenCalledWith(usuarioPersistido);
      expect(resultado).toEqual({
        token: 'jwt.token.assinado',
        id: 7,
        login: 'agente.zero',
        nome: 'Agente Zero',
        tipo: TipoUsuarioEnum.ADMIN,
      });
      expect(resultado).not.toHaveProperty('senha');
    });
  });

  // O pedido sem os campos é recusado antes de qualquer leitura ou gravação (P-164, P-169).
  it.each([
    ['autenticarUsuario', () => service.autenticarUsuario({} as never)],
  ])('recusa %s sem os campos', async (_metodo, chamar) => {
    await expect(chamar()).rejects.toMatchObject({ response: { mensagem: 'Dados inválidos' } });
  });
});
