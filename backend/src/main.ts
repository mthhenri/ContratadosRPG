import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';
import { WsIoAdapter } from './core/gateway/ws-io.adapter';
import { configurarDocumentacaoOpenApi } from './core/openapi';
import { criarRegraOrigem } from './core/origem/origem-permitida';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configurarDocumentacaoOpenApi(app);
  // Avatar da ficha em `ArmazenamentoLocalProvedor` (m3-62, dev sem credencial R2): serve
  // `backend/uploads/` estático sob `/uploads` — `NestExpressApplication`, já habilitado por
  // `@nestjs/platform-express`, sem dependência nova.
  app.useStaticAssets(resolve(__dirname, '..', 'uploads'), { prefix: '/uploads' });
  const configService = app.get(ConfigService);
  const { porta, frontendOrigens } = configService.obterConfiguracaoAplicacao();
  // Gateway de tempo real (SYSTEM.SPEC §9): as origens do Socket.IO são travadas em
  // APP_FRONTEND_ORIGEM pelo adaptador, espelhando o CORS HTTP abaixo (§10.6).
  app.useWebSocketAdapter(new WsIoAdapter(app, frontendOrigens));
  // Em produção o frontend (Cloudflare Pages) e a API (Render) ficam em origens distintas, então a
  // origem permitida vem de APP_FRONTEND_ORIGEM (SYSTEM.SPEC §10.6). Em desenvolvimento a
  // chamada passa pelo proxy do dev-server, mas manter o CORS ligado não atrapalha.
  // São dois sites na mesma API, o da 4.1.4 e o da 5.0.0 (m13-02), mais as prévias de cada um.
  const origemPermitida = criarRegraOrigem(frontendOrigens);
  app.enableCors({
    origin: (origem: string | undefined, callback: (erro: Error | null, permitida?: boolean) => void) => {
      const permitida = origemPermitida(origem);
      callback(permitida ? null : new Error('Origem não permitida pelo CORS'), permitida);
    },
  });
  await app.listen(porta);
}
void bootstrap();
