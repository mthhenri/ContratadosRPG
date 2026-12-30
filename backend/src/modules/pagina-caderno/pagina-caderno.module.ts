import { forwardRef, Module } from '@nestjs/common';

import { CalendarioModule } from '../calendario/calendario.module';
import { CampanhaModule } from '../campanha/campanha.module';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { QuadroPropagacaoModule } from '../quadro-propagacao/quadro-propagacao.module';
import { PaginaCadernoController } from './pagina-caderno.controller';
import { PaginaCadernoRepository } from './pagina-caderno.repository';
import { PaginaCadernoService } from './pagina-caderno.service';

@Module({
  imports: [CalendarioModule, CampanhaModule, QuadroPropagacaoModule, forwardRef(() => GatewayModule)],
  controllers: [PaginaCadernoController],
  providers: [PaginaCadernoRepository, PaginaCadernoService],
  exports: [PaginaCadernoService],
})
export class PaginaCadernoModule {}
