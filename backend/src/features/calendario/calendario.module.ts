import { Module } from '@nestjs/common';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { CampanhaModule } from '../campanha/campanha.module';
import { CalendarioAnexoRepository } from './repositories/calendario-anexo.repository';
import { CalendarioController } from './controllers/calendario.controller';
import { CalendarioRepository } from './repositories/calendario.repository';
import { CalendarioService } from './services/calendario.service';

/**
 * Módulo `calendario` — o calendário do mundo do jogo da campanha. Lê `documento` e `pagina_caderno`
 * só por SQL de leitura para decidir a visibilidade de um anexo; não depende dos módulos deles. O Caderno
 * depende deste (e não o contrário): avisa o calendário quando uma página com anexos muda.
 */
@Module({
  imports: [CampanhaModule, GatewayModule],
  controllers: [CalendarioController],
  providers: [CalendarioRepository, CalendarioAnexoRepository, CalendarioService],
  exports: [CalendarioService],
})
export class CalendarioModule {}
