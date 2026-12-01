import { forwardRef, Module } from '@nestjs/common';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { CampanhaModule } from '../campanha/campanha.module';
import { CalendarioAnexoRepository } from './calendario-anexo.repository';
import { CalendarioController } from './calendario.controller';
import { CalendarioRepository } from './calendario.repository';
import { CalendarioService } from './calendario.service';

/**
 * Módulo `calendario` — o calendário do mundo do jogo da campanha. Lê `documento` e `pagina_caderno`
 * só por SQL de leitura para decidir a visibilidade de um anexo; não depende dos módulos deles.
 */
@Module({
  imports: [CampanhaModule, forwardRef(() => GatewayModule)],
  controllers: [CalendarioController],
  providers: [CalendarioRepository, CalendarioAnexoRepository, CalendarioService],
})
export class CalendarioModule {}
