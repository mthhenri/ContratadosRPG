import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { TipoMotorEnum, TipoUsuarioEnum } from '@contratados-rpg/shared/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnauthorizedAccessException } from '../../../core/exceptions';
import { contextoMotor } from '../../../core/motor';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { AutorizacaoGuard } from './autorizacao.guard';
import type { UsuarioService } from '../services/usuario.service';

describe('AutorizacaoGuard', () => {
  const usuario: JwtPayload = {
    sub: 7,
    login: 'agente.zero',
    tipo: TipoUsuarioEnum.ADMIN,
    tokenVersao: 2,
  };
  let recuperarSessao: ReturnType<typeof vi.fn>;
  let getAllAndOverride: ReturnType<typeof vi.fn>;
  let guard: AutorizacaoGuard;

  const contexto = (user?: JwtPayload): ExecutionContext =>
    ({
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    recuperarSessao = vi.fn();
    getAllAndOverride = vi.fn();
    guard = new AutorizacaoGuard(
      { getAllAndOverride } as unknown as Reflector,
      { recuperarSessao } as unknown as UsuarioService,
    );
  });

  it('libera rota pública sem exigir payload ou consultar sessão', async () => {
    getAllAndOverride.mockReturnValueOnce(true);
    await expect(guard.canActivate(contexto())).resolves.toBe(true);
    expect(recuperarSessao).not.toHaveBeenCalled();
  });

  it('rejeita versão de token desatualizada com 401', async () => {
    getAllAndOverride.mockReturnValueOnce(false).mockReturnValueOnce(undefined);
    recuperarSessao.mockResolvedValue({ tipo: TipoUsuarioEnum.ADMIN, tokenVersao: 3, isDeleted: false });
    await expect(guard.canActivate(contexto(usuario))).rejects.toThrow(UnauthorizedException);
  });

  it('rejeita conta excluída com 401', async () => {
    getAllAndOverride.mockReturnValueOnce(false).mockReturnValueOnce(undefined);
    recuperarSessao.mockResolvedValue({ tipo: TipoUsuarioEnum.ADMIN, tokenVersao: 2, isDeleted: true });
    await expect(guard.canActivate(contexto(usuario))).rejects.toThrow(UnauthorizedException);
  });

  it('rejeita sessão inexistente com 401', async () => {
    getAllAndOverride.mockReturnValueOnce(false).mockReturnValueOnce(undefined);
    recuperarSessao.mockResolvedValue(null);
    await expect(guard.canActivate(contexto(usuario))).rejects.toThrow(UnauthorizedException);
  });

  it('rejeita NORMAL em rota exclusiva de ADMIN com 403', async () => {
    getAllAndOverride.mockReturnValueOnce(false).mockReturnValueOnce([TipoUsuarioEnum.ADMIN]);
    recuperarSessao.mockResolvedValue({ tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 2, isDeleted: false });
    await expect(guard.canActivate(contexto(usuario))).rejects.toThrow(UnauthorizedAccessException);
  });

  it('libera ADMIN em rota exclusiva de ADMIN', async () => {
    getAllAndOverride.mockReturnValueOnce(false).mockReturnValueOnce([TipoUsuarioEnum.ADMIN]);
    recuperarSessao.mockResolvedValue({ tipo: TipoUsuarioEnum.ADMIN, tokenVersao: 2, isDeleted: false });
    await expect(guard.canActivate(contexto(usuario))).resolves.toBe(true);
  });

  describe('rota de login opcional', () => {
    const contextoMutavel = (user?: JwtPayload) => {
      const requisicao: { user?: JwtPayload } = { user };
      const executionContext = {
        getHandler: vi.fn(),
        getClass: vi.fn(),
        switchToHttp: () => ({ getRequest: () => requisicao }),
      } as unknown as ExecutionContext;
      return { requisicao, executionContext };
    };

    it('sem token segue como visitante e não consulta a sessão', async () => {
      getAllAndOverride.mockReturnValueOnce('opcional');
      const { requisicao, executionContext } = contextoMutavel();
      await expect(guard.canActivate(executionContext)).resolves.toBe(true);
      expect(requisicao.user).toBeUndefined();
      expect(recuperarSessao).not.toHaveBeenCalled();
    });

    it('com sessão viva usa o tipo atual do banco, não o do token', async () => {
      getAllAndOverride.mockReturnValueOnce('opcional');
      recuperarSessao.mockResolvedValue({ tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 2, isDeleted: false });
      const { requisicao, executionContext } = contextoMutavel(usuario);
      await expect(guard.canActivate(executionContext)).resolves.toBe(true);
      expect(requisicao.user).toEqual({ ...usuario, tipo: TipoUsuarioEnum.NORMAL });
    });

    it('token revogado vira visitante em vez de falhar', async () => {
      getAllAndOverride.mockReturnValueOnce('opcional');
      recuperarSessao.mockResolvedValue({ tipo: TipoUsuarioEnum.ADMIN, tokenVersao: 9, isDeleted: false });
      const { requisicao, executionContext } = contextoMutavel(usuario);
      await expect(guard.canActivate(executionContext)).resolves.toBe(true);
      expect(requisicao.user).toBeUndefined();
    });
  });

  describe('trava da 5.0.0 (m13-03)', () => {
    const { NORMAL, TESTER, ADMIN } = TipoUsuarioEnum;
    const { V4, V5 } = TipoMotorEnum;

    it.each([
      { tipo: NORMAL, site: V5, passa: false },
      { tipo: TESTER, site: V5, passa: true },
      { tipo: ADMIN, site: V5, passa: true },
      { tipo: NORMAL, site: V4, passa: true },
    ])('$tipo pelo site $site: passa = $passa', async ({ tipo, site, passa }) => {
      recuperarSessao.mockResolvedValue({ tipo, tokenVersao: 2, isDeleted: false });
      // O token diz ADMIN: quem vale é o tipo do banco.
      const pedido = contextoMotor.run(site, () => guard.canActivate(contexto(usuario)));
      if (passa) await expect(pedido).resolves.toBe(true);
      else await expect(pedido).rejects.toThrow(UnauthorizedAccessException);
    });

    it('rota pública continua aberta ao site da 5.0.0, como o login', async () => {
      getAllAndOverride.mockReturnValueOnce(true);
      await expect(contextoMotor.run(V5, () => guard.canActivate(contexto()))).resolves.toBe(true);
    });
  });
});
