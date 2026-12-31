import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from './config/config.module';
import { GatewayModule } from './core/gateway/gateway.module';
import { DatabaseModule } from './database/database.module';
import { GlobalExceptionFilter } from './core/filters/global-exception.filter';
import { MotorRequisicaoMiddleware } from './core/motor';
import { ResponseFormatInterceptor } from './core/interceptors/response-format.interceptor';
import { HealthController } from './health/health.controller';
import { AutenticacaoModule } from './features/autenticacao/autenticacao.module';
import { JwtAuthGuard } from './features/autenticacao/guards/autenticacao.guard';
import { UsuarioModule } from './features/usuario/usuario.module';
import { ImpersonacaoModule } from './features/impersonacao/impersonacao.module';
import { AutorizacaoGuard } from './features/usuario/guards/autorizacao.guard';
import { CampanhaVersaoGuard } from './features/campanha/guards/campanha-versao.guard';
import { CampanhaModule } from './features/campanha/campanha.module';
import { CampanhaProjecaoModule } from './features/campanha-projecao/campanha-projecao.module';
import { FichaModule } from './features/ficha/ficha.module';
import { FichaAgenteModule } from './features/ficha-agente/ficha-agente.module';
import { EncontroModule } from './features/encontro/encontro.module';
import { CenaModule } from './features/cena/cena.module';
import { RolagemModule } from './features/rolagem/rolagem.module';
import { PaginaCadernoModule } from './features/pagina-caderno/pagina-caderno.module';
import { DocumentoModule } from './features/documento/documento.module';
import { CalendarioModule } from './features/calendario/calendario.module';
import { QuadroModule } from './features/quadro/quadro.module';
import { PatchnoteModule } from './features/patchnote/patchnote.module';
import { LivroModule } from './features/livro/livro.module';

/**
 * Módulo raiz da aplicação. Registra a infraestrutura genérica (`core/`) global, o
 * `HealthController` (endpoint operacional `GET /health`) e os módulos de negócio
 * `autenticacao` (registro/login), `usuario` (perfil e troca de senha), `campanha` (CRUD de
 * campanha, m2-04), `ficha` (CRUD da ficha de jogador com permissões e validação via motor de
 * regras, m3-03) e `rolagem` (persistência das rolagens disparadas a partir de uma ficha, m3-27) e `patchnote`
 * (notas de versão públicas lidas do armazenamento, pn-03).
 * O `GatewayModule` provê o gateway de tempo real broadcast-only (§9, m3-05). O `JwtAuthGuard`
 * global (`APP_GUARD`) exige JWT em todas as rotas, exceto as `@Public()`.
 */
@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    AutenticacaoModule,
    UsuarioModule,
    ImpersonacaoModule,
    CampanhaModule,
    CampanhaProjecaoModule,
    FichaModule,
    FichaAgenteModule,
    RolagemModule,
    EncontroModule,
    CenaModule,
    PaginaCadernoModule,
    DocumentoModule,
    QuadroModule,
    CalendarioModule,
    PatchnoteModule,
    LivroModule,
    GatewayModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseFormatInterceptor },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: AutorizacaoGuard },
    { provide: APP_GUARD, useClass: CampanhaVersaoGuard },
  ],
})
export class AppModule implements NestModule {
  /** Toda rota sabe de qual versão das regras é o site que pediu (m12-07). */
  configure(consumidor: MiddlewareConsumer): void {
    consumidor.apply(MotorRequisicaoMiddleware).forRoutes('{*rota}');
  }
}
