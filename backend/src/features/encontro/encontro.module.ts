import { Module } from '@nestjs/common';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { StorageModule } from '../../core/storage';
import { CampanhaModule } from '../campanha/campanha.module';
import { FichaModule } from '../ficha/ficha.module';
import { FichaAgenteModule } from '../ficha-agente/ficha-agente.module';
import { EncontroController } from './controllers/encontro.controller';
import { EncontroOuvinte } from './listeners/encontro.ouvinte';
import { EncontroRepository } from './repositories/encontro.repository';
import { EncontroService } from './services/encontro.service';
import { EncontroV5Service } from './services/encontro-v5.service';

/**
 * Módulo `encontro` (m7) — o Encontro de Combate; dono das queries de `encontro`,
 * `encontro_combatente` e `encontro_evento`. Importa o `CampanhaModule` (papel do solicitante:
 * mestre conduz, membro lê) e o `FichaModule` — este último é o que sustenta a **fonte única**:
 * toda leitura de permissão de ficha e toda escrita de vida/energia passam pela `FichaService`,
 * dona dessa regra, em vez de serem reimplementadas aqui (proibição #28).
 */
@Module({
  imports: [
    StorageModule, CampanhaModule, FichaModule, FichaAgenteModule,
    GatewayModule,
  ],
  controllers: [EncontroController],
  providers: [EncontroRepository, EncontroService, EncontroV5Service, EncontroOuvinte],
  exports: [EncontroRepository, EncontroService],
})
export class EncontroModule {}
