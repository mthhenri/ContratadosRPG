import { Module } from '@nestjs/common';
import { SessionTokenModule } from '../session/session-token.module';
import { AvisosInternos } from './avisos-internos';
import { CampanhaGateway } from './campanha.gateway';

/**
 * Tempo real da API (SYSTEM.SPEC §9). Só entrega: confere o token da conexão, emite o que as services
 * mandam e repassa os `AvisosInternos` a quem se inscreveu. **Não importa nada de `features/`** — a entrada
 * em cada sala fica no gateway do módulo dono da permissão (`FichaGateway`, `CampanhaSalaGateway`,
 * `FichaAgenteGateway`), que divide a mesma conexão.
 */
@Module({
  imports: [SessionTokenModule],
  providers: [CampanhaGateway, AvisosInternos],
  exports: [CampanhaGateway, AvisosInternos],
})
export class GatewayModule {}
