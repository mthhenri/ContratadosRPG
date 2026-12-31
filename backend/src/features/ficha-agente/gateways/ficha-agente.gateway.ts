import {
    ConnectedSocket,
    MessageBody,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from "@nestjs/websockets";
import type { FichaRecuperarDto } from "@contratados-rpg/shared/dtos/ficha";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { ocultarPrivadoDaRevisao, type FichaAgenteRevisoesDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import type { Server, Socket } from "socket.io";
import { salaFichaAgente, salaFichaAgenteLeitura } from "../../../core/gateway/salas-ficha-agente";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaService } from "../../ficha/services/ficha.service";

/** Resposta de quem pede para entrar na sala. */
interface EntradaSalaResultado {
    readonly sucesso: boolean;
}

const ENTRADA_ACEITA: EntradaSalaResultado = {
    sucesso: true,
};

const ENTRADA_RECUSADA: EntradaSalaResultado = {
    sucesso: false,
};

const EVENTO_ENTRAR = "ficha-agente:entrar";
const EVENTO_SAIR = "ficha-agente:sair";
const EVENTO_MUDOU = "ficha-agente:mudou";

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
    @SubscribeMessage(EVENTO_ENTRAR)
    async entrar(
        @ConnectedSocket() cliente: Socket,
        @MessageBody() dto: FichaRecuperarDto,
    ): Promise<EntradaSalaResultado> {
        // Quem é, e qual ficha.
        const { usuario } = cliente.data as { usuario?: JwtPayload };
        if (!usuario || !Number.isInteger(dto?.id)) return ENTRADA_RECUSADA;

        try {
            const fichaRecuperarDto: FichaRecuperarDto = {
                id: dto.id,
            };

            const comPermissao = await this.fichaService.recuperarFichaComPermissao(fichaRecuperarDto, usuario);
            if (comPermissao.ficha.motor !== TipoMotorEnum.V5) return ENTRADA_RECUSADA;

            // Só numa das duas salas.
            await this.sair(cliente, dto);
            const sala = comPermissao.podeEditar ? salaFichaAgente(dto.id) : salaFichaAgenteLeitura(dto.id);
            await cliente.join(sala);
            return ENTRADA_ACEITA;
        } catch {
            return ENTRADA_RECUSADA;
        }
    }

    @SubscribeMessage(EVENTO_SAIR)
    async sair(@ConnectedSocket() cliente: Socket, @MessageBody() dto: FichaRecuperarDto): Promise<void> {
        await cliente.leave(salaFichaAgente(dto?.id));
        await cliente.leave(salaFichaAgenteLeitura(dto?.id));
    }

    /** Chamar só depois de a gravação ser confirmada no banco. */
    emitirMudanca(evento: FichaAgenteRevisoesDto): void {
        // Quem edita recebe tudo.
        const salaEdicao = salaFichaAgente(evento.id);
        this.servidor.to(salaEdicao).emit(EVENTO_MUDOU, evento);

        // Quem só visualiza não recebe o que é privado.
        const fichaAgenteRevisoesDto: FichaAgenteRevisoesDto = {
            id: evento.id,
            revisao: evento.revisao,
            resumo: evento.resumo,
            revisoes: evento.revisoes?.map(ocultarPrivadoDaRevisao) ?? null,
        };

        const salaLeitura = salaFichaAgenteLeitura(evento.id);
        this.servidor.to(salaLeitura).emit(EVENTO_MUDOU, fichaAgenteRevisoesDto);
    }
}
