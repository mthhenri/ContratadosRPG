import { type ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import { AUTENTICACAO_OPCIONAL, IS_PUBLIC_KEY } from "../../../core/decorators/public.decorator";

/**
 * Guard global de autenticação (registrado via `APP_GUARD` — SYSTEM.SPEC §12). Exige um
 * JWT válido em **todas** as rotas, salvo as marcadas `@Public()` (registro, login,
 * `GET /health`) — é o primeiro consumidor real do `@Public()` nascido no M0. Delega a
 * verificação do token à `JwtStrategy` via Passport (`AuthGuard('jwt')`).
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
    constructor(private readonly reflector: Reflector) {
        super();
    }

    canActivate(contexto: ExecutionContext) {
        // O que a rota pede.
        const alvos = [contexto.getHandler(), contexto.getClass()];
        const rotaPublica = this.reflector.getAllAndOverride<boolean | typeof AUTENTICACAO_OPCIONAL>(
            IS_PUBLIC_KEY,
            alvos,
        );

        // Login opcional.
        if (rotaPublica === AUTENTICACAO_OPCIONAL) {
            const tentativa = this.tentarAutenticar(contexto);
            return tentativa;
        }

        // Rota pública.
        if (rotaPublica) return true;

        // O resto exige um token válido.
        const autenticacao = super.canActivate(contexto);

        return autenticacao;
    }

    /** Rota de login opcional: token ausente ou inválido segue como visitante. */
    private async tentarAutenticar(contexto: ExecutionContext): Promise<boolean> {
        try {
            await super.canActivate(contexto);
        } catch {
            // Visitante: `request.user` fica ausente.
        }

        return true;
    }
}
