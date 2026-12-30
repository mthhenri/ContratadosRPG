import { forwardRef, Module } from '@nestjs/common';
import { CampanhaModule } from '../campanha/campanha.module';
import { DocumentoModule } from '../documento/documento.module';
import { PaginaCadernoModule } from '../pagina-caderno/pagina-caderno.module';
import { QuadroPropagacaoModule } from '../quadro-propagacao/quadro-propagacao.module';
import { QuadroController } from './quadro.controller';
import { QuadroService } from './quadro.service';

/**
 * Módulo `quadro` (quadro-01) — o quadro de investigação da campanha. Documento e página são
 * validados pelas services donas; a dependência é de mão única.
 */
@Module({
  imports: [
    CampanhaModule,
    forwardRef(() => DocumentoModule),
    forwardRef(() => PaginaCadernoModule),
    QuadroPropagacaoModule,
  ],
  controllers: [QuadroController],
  providers: [QuadroService],
})
export class QuadroModule {}
