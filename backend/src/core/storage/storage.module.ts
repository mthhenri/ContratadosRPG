import { Module } from '@nestjs/common';
import { ConfigModule } from '../../config/config.module';
import { ConfigService } from '../../config/config.service';
import type { StorageProvider } from './storage-provider.interface';
import { createStorageProvider } from './storage-provider.factory';

/** Token de injeção do `StorageProvider` ativo — a implementação concreta é resolvida em runtime. */
export const ARMAZENAMENTO_PROVEDOR = Symbol('ARMAZENAMENTO_PROVEDOR');

/**
 * Módulo de armazenamento de blob (m3-62) — expõe o `StorageProvider` ativo, escolhido em
 * runtime por `ARMAZENAMENTO_PROVEDOR` (`ConfigService.obterConfiguracaoArmazenamento`, toggle
 * explícito de ambiente, não "variável ausente"). Só a implementação selecionada é instanciada —
 * em `local`, o `R2StorageProvider` (e suas credenciais `ARMAZENAMENTO_R2_*`) nunca é
 * construído, então nenhuma delas é exigida fora do caminho `r2`.
 */
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: ARMAZENAMENTO_PROVEDOR,
      useFactory: (configService: ConfigService): StorageProvider =>
        createStorageProvider(configService.obterConfiguracaoArmazenamento()),
      inject: [ConfigService],
    },
  ],
  exports: [ARMAZENAMENTO_PROVEDOR],
})
export class StorageModule {}
