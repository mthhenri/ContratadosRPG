import { Module } from "@nestjs/common";
import { GatewayModule } from "../../core/gateway/gateway.module";
import { CampanhaModule } from "../campanha/campanha.module";
import { CalendarioEventoController } from "./controllers/calendario-evento.controller";
import { CalendarioController } from "./controllers/calendario.controller";
import { CalendarioAnexoRepository } from "./repositories/calendario-anexo.repository";
import { CalendarioEventoRepository } from "./repositories/calendario-evento.repository";
import { CalendarioEventoService } from "./services/calendario-evento.service";
import { CalendarioService } from "./services/calendario.service";

/**
 * O calendário do mundo do jogo da campanha. Lê `documento` e `pagina_caderno` só por SQL de leitura para decidir a
 * visibilidade de um anexo; não depende dos módulos deles. O Caderno depende deste (e não o contrário): avisa o
 * calendário quando uma página com anexos muda.
 */
@Module({
    imports: [CampanhaModule, GatewayModule],
    controllers: [CalendarioController, CalendarioEventoController],
    providers: [
        CalendarioEventoRepository,
        CalendarioAnexoRepository,
        CalendarioService,
        CalendarioEventoService,
    ],
    exports: [CalendarioService],
})
export class CalendarioModule {}
