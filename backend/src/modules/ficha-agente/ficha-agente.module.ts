import { Module } from "@nestjs/common";
import { ArmazenamentoModule } from "../../core/armazenamento";
import { FichaModule } from "../ficha/ficha.module";
import { UsuarioModule } from "../usuario/usuario.module";
import { FichaAgenteController } from "./ficha-agente.controller";
import { FichaAgenteGateway } from "./ficha-agente.gateway";
import { FichaAgenteService } from "./ficha-agente.service";
import { FichaCopiaService } from "./ficha-copia.service";
import { FichaMudancaRepository } from "./ficha-mudanca.repository";

/**
 * A ficha de agente 5.0.0 (m13-05): muda aos pedaços, e cada gravação fica em `ficha_mudanca`. A
 * tabela `ficha` e as permissões continuam no `FichaModule`.
 */
@Module({
    imports: [ArmazenamentoModule, FichaModule, UsuarioModule],
    controllers: [FichaAgenteController],
    providers: [
        FichaMudancaRepository, FichaAgenteGateway, FichaAgenteService, FichaCopiaService,
    ],
    exports: [FichaAgenteService],
})
export class FichaAgenteModule {}
