import { Module } from "@nestjs/common";
import { StorageModule } from "../../core/storage";
import { FichaModule } from "../ficha/ficha.module";
import { UsuarioModule } from "../usuario/usuario.module";
import { FichaAgenteController } from "./controllers/ficha-agente.controller";
import { FichaAgenteGateway } from "./gateways/ficha-agente.gateway";
import { FichaAgenteService } from "./services/ficha-agente.service";
import { FichaCopiaService } from "./services/ficha-copia.service";
import { FichaMudancaRepository } from "./repositories/ficha-mudanca.repository";

/**
 * A ficha de agente 5.0.0 (m13-05): muda aos pedaços, e cada gravação fica em `ficha_mudanca`. A
 * tabela `ficha` e as permissões continuam no `FichaModule`.
 */
@Module({
    imports: [StorageModule, FichaModule, UsuarioModule],
    controllers: [FichaAgenteController],
    providers: [
        FichaMudancaRepository, FichaAgenteGateway, FichaAgenteService, FichaCopiaService,
    ],
    exports: [FichaAgenteService],
})
export class FichaAgenteModule {}
