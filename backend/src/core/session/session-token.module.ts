import { Module } from '@nestjs/common';
import { JwtModule, type JwtModuleOptions } from '@nestjs/jwt';
import { ConfigService } from '../../config/config.service';
import { SessionTokenService } from './session-token.service';

/** Configuração compartilhada e única do JWT e de sua projeção de sessão. */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const { secreto, expiracao } = configService.obterConfiguracaoJwt();
        return { secret: secreto, signOptions: { expiresIn: expiracao as `${number}d` } };
      },
    }),
  ],
  providers: [SessionTokenService],
  exports: [JwtModule, SessionTokenService],
})
export class SessionTokenModule {}
