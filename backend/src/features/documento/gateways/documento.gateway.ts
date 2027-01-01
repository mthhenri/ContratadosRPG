import type { OnModuleInit } from "@nestjs/common";
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type {
    DocumentoLeituraConexaoInternoRemoverDto,
    DocumentoLeituraInformarDto,
    DocumentoLeituraInternoInformarDto,
    DocumentoLeituraUsuarioInternoRemoverDto,
} from "@contratados-rpg/shared/dtos/documento";
import type { Socket } from "socket.io";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { obterUsuarioConexao } from "../../../core/gateway/conexao";
import { DocumentoLeituraService } from "../services/documento-leitura.service";
import { DocumentoService } from "../services/documento.service";

type RemoverLeituraUsuario = (dto: DocumentoLeituraUsuarioInternoRemoverDto) => void;
type RemoverLeituraConexao = (dto: DocumentoLeituraConexaoInternoRemoverDto) => void;

/** Quem está lendo cada documento da Biblioteca (m9-09). Divide a conexão com o `CampanhaGateway`. */
@WebSocketGateway()
export class DocumentoGateway implements OnModuleInit {
    constructor(
        private readonly documentoService: DocumentoService,
        private readonly documentoLeituraService: DocumentoLeituraService,
        private readonly avisosInternos: AvisosInternos,
    ) {}

    /** Quem perde o acesso, sai da campanha ou cai deixa de aparecer como leitor. */
    onModuleInit(): void {
        // As remoções presas ao serviço de leitura.
        const removerUsuario = this.documentoLeituraService.removerLeituraUsuario.bind(
            this.documentoLeituraService,
        ) as RemoverLeituraUsuario;
        const removerConexao = this.documentoLeituraService.removerLeituraConexao.bind(
            this.documentoLeituraService,
        ) as RemoverLeituraConexao;

        // Ouve a perda de acesso e a queda da conexão.
        this.avisosInternos.ouvir("acessoMudou", removerUsuario);
        this.avisosInternos.ouvir("conexaoSaiu", removerConexao);
    }

    /**
     * O cliente informa o documento que está lendo, ou `null`. A `DocumentoService` decide se ele pode ler.
     * A recusa é silenciosa, como a da presença do Caderno.
     */
    @SubscribeMessage("documento:leitura")
    async informarLeitura(
        @ConnectedSocket() cliente: Socket,
        @MessageBody() dto: DocumentoLeituraInformarDto,
    ): Promise<void> {
        // Conexão sem usuário é ignorada.
        const usuario = obterUsuarioConexao(cliente);

        if (!usuario) {
            return;
        }

        // A leitura segue para o serviço.
        try {
            const documentoLeituraInternoInformarDto: DocumentoLeituraInternoInformarDto = {
                conexaoId: cliente.id,
                campanhaId: dto.campanhaId,
                documentoId: dto.documentoId,
            };

            await this.documentoService.informarLeitura(documentoLeituraInternoInformarDto, usuario);
        } catch {
            return;
        }
    }
}
