import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type { FichaRecuperarDto, FichaSalaSairDto } from "@contratados-rpg/shared/dtos/ficha";
import type { Socket } from "socket.io";
import { obterUsuarioConexao, type EntradaSalaResultado } from "../../../core/gateway/conexao";
import { salaFicha } from "../../../core/gateway/salas";
import { FichaService } from "../services/ficha.service";

const ENTRADA_RECUSADA: EntradaSalaResultado = {
    sucesso: false,
};

const ENTRADA_ACEITA: EntradaSalaResultado = {
    sucesso: true,
};

/** Entrada e saída da sala da ficha 4.1.x. Divide a conexão com o `CampanhaGateway`. */
@WebSocketGateway()
export class FichaGateway {
    constructor(private readonly fichaService: FichaService) {}

    /** A mesma permissão de visualização do REST (§14) decide quem entra. */
    @SubscribeMessage("ficha:entrar")
    async entrar(
        @ConnectedSocket() cliente: Socket,
        @MessageBody() dto: FichaRecuperarDto,
    ): Promise<EntradaSalaResultado> {
        // Só conexão identificada entra
        const usuario = obterUsuarioConexao(cliente);

        if (!usuario) {
            return ENTRADA_RECUSADA;
        }

        // Quem não pode ver a ficha é recusado
        try {
            const fichaRecuperarDto: FichaRecuperarDto = {
                id: dto.id,
            };

            await this.fichaService.recuperarFicha(fichaRecuperarDto, usuario);
        } catch {
            return ENTRADA_RECUSADA;
        }

        // Entra na sala dela
        const sala = salaFicha(dto.id);

        await cliente.join(sala);

        return ENTRADA_ACEITA;
    }

    @SubscribeMessage("ficha:sair")
    async sair(@ConnectedSocket() cliente: Socket, @MessageBody() dto: FichaSalaSairDto): Promise<void> {
        // Sai da sala da ficha
        const sala = salaFicha(dto.id);

        await cliente.leave(sala);
    }
}
