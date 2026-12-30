import { Module } from '@nestjs/common';
import { ArmazenamentoModule } from '../../core/armazenamento';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { CampanhaModule } from '../campanha/campanha.module';
import { QuadroPropagacaoModule } from '../quadro-propagacao/quadro-propagacao.module';
import { DocumentoController } from './documento.controller';
import { DocumentoPastaController } from './documento-pasta.controller';
import { DocumentoPastaRepository } from './documento-pasta.repository';
import { DocumentoPastaService } from './documento-pasta.service';
import { DocumentoLeituraService } from './documento-leitura.service';
import { DocumentoGateway } from './documento.gateway';
import { DocumentoRepository } from './documento.repository';
import { DocumentoService } from './documento.service';

/**
 * Módulo `documento` (m9-02) — a biblioteca de documentos da campanha; dono das queries de
 * `documento`. Exporta a `DocumentoService` porque a cena de Investigação (`m7-25`) apresenta um
 * documento chamando `revelarDocumento`/`ocultarDocumento`/`recuperarDocumento` — nunca o
 * repositório. A dependência é de mão única: este módulo não conhece o `CenaModule`. O
 * `TransacaoService` vem do `DatabaseModule`, global.
 *
 * O `DocumentoGateway` recebe do cliente o documento que está sendo lido (`m9-09`) e se inscreve nos
 * avisos que limpam a leitura: conexão que caiu, `campanha:sair` e mudança de papel.
 *
 * As pastas da Biblioteca (`DocumentoPastaService`) são serviço próprio no mesmo módulo; a
 * `DocumentoService` só a chama para limpar vínculos ao ocultar ou excluir um documento. Pelo
 * mesmo motivo ela avisa o `QuadroPropagacaoService` ao ocultar, revelar e excluir (quadro-01).
 */
@Module({
  imports: [
    CampanhaModule,
    ArmazenamentoModule,
    QuadroPropagacaoModule,
    GatewayModule,
  ],
  controllers: [DocumentoController, DocumentoPastaController],
  providers: [
    DocumentoRepository,
    DocumentoService,
    DocumentoLeituraService,
    DocumentoGateway,
    DocumentoPastaRepository,
    DocumentoPastaService,
  ],
  exports: [DocumentoService],
})
export class DocumentoModule {}
