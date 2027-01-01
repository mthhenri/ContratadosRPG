import { Module } from "@nestjs/common";
import { GatewayModule } from "../../core/gateway/gateway.module";
import { CampanhaSalaGateway } from "./gateways/campanha-sala.gateway";
import { CampanhaController } from "./controllers/campanha.controller";
import { CampanhaRepository } from "./repositories/campanha.repository";
import { CampanhaService } from "./services/campanha.service";

/**
 * Módulo `campanha` (SYSTEM.SPEC §13): CRUD de campanha com o criador virando `MESTRE`,
 * listagem das campanhas do usuário e gestão restrita ao mestre (m2-04). Dono das queries
 * de `campanha`/`campanha_membro`; exporta o repositório para os módulos que o injetam
 * (ex.: `ficha`, nas próximas tasks).
 */
@Module({
    imports: [GatewayModule],
    controllers: [CampanhaController],
    providers: [CampanhaRepository, CampanhaService, CampanhaSalaGateway],
    exports: [CampanhaRepository, CampanhaService],
})
export class CampanhaModule {}
