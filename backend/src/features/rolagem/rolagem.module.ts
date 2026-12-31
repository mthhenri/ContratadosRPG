import { Module } from "@nestjs/common";
import { GatewayModule } from "../../core/gateway/gateway.module";
import { CampanhaModule } from "../campanha/campanha.module";
import { EncontroModule } from "../encontro/encontro.module";
import { FichaModule } from "../ficha/ficha.module";
import { RolagemController } from "./controllers/rolagem.controller";
import { RolagemOuvinte } from "./listeners/rolagem.ouvinte";
import { RolagemRepository } from "./repositories/rolagem.repository";
import { RolagemIdentidadeService } from "./services/rolagem-identidade.service";
import { RolagemService } from "./services/rolagem.service";

/**
 * Módulo `rolagem` (m3-27): persistência das rolagens disparadas a partir de uma ficha — dono das
 * queries de `rolagem`. Importa o `FichaModule` (reusa `FichaService.recuperarFicha` para a
 * permissão de visualização, §14, sem duplicar regra — proibição #28) e o `CampanhaModule` (papel
 * do solicitante no feed da campanha, via `CampanhaRepository`).
 */
@Module({
    imports: [FichaModule, CampanhaModule, EncontroModule, GatewayModule],
    controllers: [RolagemController],
    providers: [RolagemRepository, RolagemService, RolagemIdentidadeService, RolagemOuvinte],
    exports: [RolagemRepository, RolagemService, RolagemIdentidadeService],
})
export class RolagemModule {}
