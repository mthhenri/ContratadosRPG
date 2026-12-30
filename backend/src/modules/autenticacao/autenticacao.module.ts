import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { SessaoTokenModule } from '../../core/sessao/sessao-token.module';
import { UsuarioModule } from '../usuario/usuario.module';
import { AutenticacaoController } from './autenticacao.controller';
import { AutenticacaoService } from './autenticacao.service';
import { JwtStrategy } from './jwt.strategy';
import { PassagemRepository } from './passagem.repository';
import { PassagemService } from './passagem.service';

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
    SessaoTokenModule,
  ],
  controllers: [AutenticacaoController],
  providers: [AutenticacaoService, PassagemRepository, PassagemService, JwtStrategy],
})
export class AutenticacaoModule {}
