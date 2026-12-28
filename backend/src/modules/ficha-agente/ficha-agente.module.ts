import { Module } from "@nestjs/common";
import { FichaModule } from "../ficha/ficha.module";
import { UsuarioModule } from "../usuario/usuario.module";
import { FichaAgenteController } from "./ficha-agente.controller";
import { FichaAgenteService } from "./ficha-agente.service";
import { FichaMudancaRepository } from "./ficha-mudanca.repository";

/**
 * A ficha de agente 5.0.0 (m13-05): muda aos pedaços, e cada gravação fica em `ficha_mudanca`. A
 * tabela `ficha` e as permissões continuam no `FichaModule`.
 */
@Module({
    imports: [FichaModule, UsuarioModule],
    controllers: [FichaAgenteController],
    providers: [FichaMudancaRepository, FichaAgenteService],
    exports: [FichaAgenteService],
})
export class FichaAgenteModule {}
