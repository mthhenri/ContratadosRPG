import {
    ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer,
} from "@nestjs/websockets";
import type { FichaRecuperarDto } from "@contratados-rpg/shared/dtos/ficha";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import {
    ocultarPrivadoDaRevisao, type FichaAgenteRevisoesDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import type { Server, Socket } from "socket.io";
import { salaFichaAgente, salaFichaAgenteLeitura } from "../../../core/gateway/salas-ficha-agente";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaService } from "../../ficha/services/ficha.service";

/** Resposta de quem pede para entrar na sala. */
interface EntradaSalaResultado {
    readonly sucesso: boolean;
}

/**
 * Avisos da ficha 5.0.0 (m13-06). Divide a conexão com o `CampanhaGateway`, que confere o token e
 * guarda o usuário no socket. Só avisa: toda mudança entra por REST. Quem perde um aviso busca o que
 * falta pelo número da revisão.
 */
@WebSocketGateway()
export class FichaAgenteGateway {
    @WebSocketServer()
    private readonly servidor!: Server;

    constructor(private readonly fichaService: FichaService) {}

    /** A mesma permissão do REST decide se a pessoa entra e em qual das duas salas. */
    @SubscribeMessage("ficha-agente:entrar")
    async entrar(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: FichaRecuperarDto,
    ): Promise<EntradaSalaResultado> {
        const { usuario } = cliente.data as { usuario?: JwtPayload };
        if (!usuario || !Number.isInteger(dto?.id)) return { sucesso: false };
        try {
            const { ficha, podeEditar } = await this.fichaService.recuperarFichaComPermissao(
                { id: dto.id }, usuario,
            );
            if (ficha.motor !== TipoMotorEnum.V5) return { sucesso: false };
            await this.sair(cliente, dto);
            await cliente.join(podeEditar ? salaFichaAgente(dto.id) : salaFichaAgenteLeitura(dto.id));
            return { sucesso: true };
        } catch {
            return { sucesso: false };
        }
    }

    @SubscribeMessage("ficha-agente:sair")
    async sair(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: FichaRecuperarDto,
    ): Promise<void> {
        await cliente.leave(salaFichaAgente(dto?.id));
        await cliente.leave(salaFichaAgenteLeitura(dto?.id));
    }

    /** Chamar só depois de a gravação ser confirmada no banco. */
    emitirMudanca(evento: FichaAgenteRevisoesDto): void {
        this.servidor.to(salaFichaAgente(evento.id)).emit("ficha-agente:mudou", evento);
        this.servidor.to(salaFichaAgenteLeitura(evento.id)).emit("ficha-agente:mudou", {
            ...evento, revisoes: evento.revisoes?.map(ocultarPrivadoDaRevisao) ?? null,
        });
    }
}
