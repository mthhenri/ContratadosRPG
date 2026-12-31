import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UsuarioSessaoRecuperarDto } from '@contratados-rpg/shared/dtos/usuario';
import type { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';
import { AUTENTICACAO_OPCIONAL, IS_PUBLIC_KEY } from '../../../core/decorators/public.decorator';
import { TIPOS_PERMITIDOS_KEY } from '../../../core/decorators/tipos-permitidos.decorator';
import { UnauthorizedAccessException } from '../../../core/exceptions';
import {
  MENSAGEM_ACESSO_ANTECIPADO,
  recuperarMotorDaRequisicao,
  tipoAlcancaMotor,
} from '../../../core/motor';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { UsuarioService } from '../services/usuario.service';

/** Valida revogação e autorização por tipo com o estado atual do banco. */
@Injectable()
export class AutorizacaoGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usuarioService: UsuarioService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const alvos = [contexto.getHandler(), contexto.getClass()];
    const rotaPublica = this.reflector.getAllAndOverride<boolean | typeof AUTENTICACAO_OPCIONAL>(
      IS_PUBLIC_KEY,
      alvos,
    );
    if (rotaPublica === AUTENTICACAO_OPCIONAL) {
      await this.identificarUsuarioOpcional(contexto);
      return true;
    }
    if (rotaPublica) {
      return true;
    }

    const requisicao = contexto.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const payload = requisicao.user;
    if (!payload) {
      throw new UnauthorizedException();
    }

    const usuarioSessaoRecuperarDto: UsuarioSessaoRecuperarDto = {
      id: payload.sub,
    };

    const sessao = await this.usuarioService.recuperarSessao(usuarioSessaoRecuperarDto);
    if (!sessao || sessao.isDeleted || sessao.tokenVersao !== payload.tokenVersao) {
      throw new UnauthorizedException();
    }

    const tiposPermitidos = this.reflector.getAllAndOverride<TipoUsuarioEnum[]>(
      TIPOS_PERMITIDOS_KEY,
      alvos,
    );
    if (tiposPermitidos && !tiposPermitidos.includes(sessao.tipo)) {
      throw new UnauthorizedAccessException();
    }
    // m13-03: o site da 5.0.0 é só de testers e admins até o lançamento, em qualquer rota com login.
    if (!tipoAlcancaMotor(sessao.tipo, recuperarMotorDaRequisicao())) {
      throw new UnauthorizedAccessException(MENSAGEM_ACESSO_ANTECIPADO);
    }
    return true;
  }

  /**
   * Rota de login opcional: com token válido e sessão viva, `request.user.tipo` passa a ser o do
   * banco; sessão revogada ou excluída vira visitante (nunca erro, nunca o tipo antigo do token).
   */
  private async identificarUsuarioOpcional(contexto: ExecutionContext): Promise<void> {
    const requisicao = contexto.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const payload = requisicao.user;
    if (!payload) {
      return;
    }
    const usuarioSessaoRecuperarDto: UsuarioSessaoRecuperarDto = {
      id: payload.sub,
    };

    const sessao = await this.usuarioService.recuperarSessao(usuarioSessaoRecuperarDto);
    if (!sessao || sessao.isDeleted || sessao.tokenVersao !== payload.tokenVersao) {
      requisicao.user = undefined;
      return;
    }
    const jwtPayload: JwtPayload = {
      sub: payload.sub,
      login: payload.login,
      tipo: sessao.tipo,
      tokenVersao: payload.tokenVersao,
    };

    requisicao.user = jwtPayload;
  }
}
