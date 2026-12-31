import { Module } from '@nestjs/common';

import { CalendarioModule } from '../calendario/calendario.module';
import { CampanhaModule } from '../campanha/campanha.module';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { QuadroPropagacaoModule } from '../quadro-propagacao/quadro-propagacao.module';
import { PaginaCadernoController } from './controllers/pagina-caderno.controller';
import { PaginaCadernoRepository } from './repositories/pagina-caderno.repository';
import { PaginaCadernoService } from './services/pagina-caderno.service';

@Module({
  imports: [CalendarioModule, CampanhaModule, QuadroPropagacaoModule, GatewayModule],
  controllers: [PaginaCadernoController],
  providers: [PaginaCadernoRepository, PaginaCadernoService],
  exports: [PaginaCadernoService],
})
export class PaginaCadernoModule {}
