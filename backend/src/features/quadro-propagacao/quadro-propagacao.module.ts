import { Module } from "@nestjs/common";
import { GatewayModule } from "../../core/gateway/gateway.module";
import { QuadroPropagacaoService } from "./services/quadro-propagacao.service";
import { QuadroRepository } from "./repositories/quadro.repository";

/**
 * Eventos e ganchos do quadro. Separado do `QuadroModule` para o `DocumentoModule` e o
 * `PaginaCadernoModule` o importarem: o `QuadroModule` depende deles, e este não depende de nenhum.
 */
@Module({
    imports: [GatewayModule],
    providers: [QuadroRepository, QuadroPropagacaoService],
    exports: [QuadroRepository, QuadroPropagacaoService],
})
export class QuadroPropagacaoModule {}
