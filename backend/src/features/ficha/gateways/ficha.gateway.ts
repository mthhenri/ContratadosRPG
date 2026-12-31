import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type { FichaRecuperarDto, FichaSalaSairDto } from "@contratados-rpg/shared/dtos/ficha";
import type { Socket } from "socket.io";
import { obterUsuarioConexao, type EntradaSalaResultado } from "../../../core/gateway/conexao";
import { salaFicha } from "../../../core/gateway/salas";
import { FichaService } from "../services/ficha.service";

/** Entrada e saída da sala da ficha 4.1.x. Divide a conexão com o `CampanhaGateway`. */
@WebSocketGateway()
export class FichaGateway {
    constructor(private readonly fichaService: FichaService) {}

    /** A mesma permissão de visualização do REST (§14) decide quem entra. */
    @SubscribeMessage("ficha:entrar")
    async entrar(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: FichaRecuperarDto,
    ): Promise<EntradaSalaResultado> {
        const usuario = obterUsuarioConexao(cliente);
        if (!usuario) return { sucesso: false };

        try {
            await this.fichaService.recuperarFicha({ id: dto.id }, usuario);
        } catch {
            return { sucesso: false };
        }

        await cliente.join(salaFicha(dto.id));
        return { sucesso: true };
    }

    @SubscribeMessage("ficha:sair")
    async sair(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: FichaSalaSairDto,
    ): Promise<void> {
        await cliente.leave(salaFicha(dto.id));
    }
}
