import { forwardRef, Module } from '@nestjs/common';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { QuadroPropagacaoService } from './quadro-propagacao.service';
import { QuadroRepository } from './quadro.repository';

/**
 * Eventos e ganchos do quadro. Separado do `QuadroModule` para o `DocumentoModule` e o
 * `PaginaCadernoModule` o importarem: o `QuadroModule` depende deles, e este não depende de nenhum.
 */
@Module({
  imports: [forwardRef(() => GatewayModule)],
  providers: [QuadroRepository, QuadroPropagacaoService],
  exports: [QuadroRepository, QuadroPropagacaoService],
})
export class QuadroPropagacaoModule {}
