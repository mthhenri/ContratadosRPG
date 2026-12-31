import type { OnModuleInit } from "@nestjs/common";
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type { DocumentoLeituraInformarDto } from "@contratados-rpg/shared/dtos/documento";
import type { Socket } from "socket.io";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { obterUsuarioConexao } from "../../../core/gateway/conexao";
import { DocumentoLeituraService } from "../services/documento-leitura.service";
import { DocumentoService } from "../services/documento.service";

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
        this.avisosInternos.ouvir("acessoMudou", (dto) =>
            this.documentoLeituraService.removerLeituraUsuario(dto));
        this.avisosInternos.ouvir("conexaoSaiu", (dto) =>
            this.documentoLeituraService.removerLeituraConexao(dto));
    }

    /**
     * O cliente informa o documento que está lendo, ou `null`. A `DocumentoService` decide se ele pode ler.
     * A recusa é silenciosa, como a da presença do Caderno.
     */
    @SubscribeMessage("documento:leitura")
    async informarLeitura(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: DocumentoLeituraInformarDto,
    ): Promise<void> {
        const usuario = obterUsuarioConexao(cliente);
        if (!usuario) return;

        try {
            await this.documentoService.informarLeitura({ ...dto, conexaoId: cliente.id }, usuario);
        } catch {
            return;
        }
    }
}
