import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { SessionTokenModule } from '../../core/session/session-token.module';
import { UsuarioModule } from '../usuario/usuario.module';
import { AutenticacaoController } from './controllers/autenticacao.controller';
import { AutenticacaoService } from './services/autenticacao.service';
import { JwtStrategy } from './jwt.strategy';
import { PassagemRepository } from './repositories/passagem.repository';
import { PassagemService } from './services/passagem.service';

/**
 * Módulo `autenticacao` (SYSTEM.SPEC §12/§13): registro, login e emissão de JWT. Consome a
 * persistência do `UsuarioModule`. O `JwtModule` é configurado a partir do `ConfigService`
 * (`JWT_SECRETO`/`JWT_EXPIRACAO`) — nunca `process.env` direto (proibição #10). Registra a
 * `JwtStrategy`; o `JwtAuthGuard` global é registrado como `APP_GUARD` no `AppModule`.
 */
@Module({
  imports: [
    UsuarioModule,
    PassportModule,
    SessionTokenModule,
  ],
  controllers: [AutenticacaoController],
  providers: [AutenticacaoService, PassagemRepository, PassagemService, JwtStrategy],
})
export class AutenticacaoModule {}
