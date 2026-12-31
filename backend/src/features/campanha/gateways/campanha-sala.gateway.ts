import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type {
    CampanhaMembroInternoRecuperadoDto, CampanhaRecuperarDto, CampanhaSalaSairDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type { PaginaCadernoEsquadraoPresencaDto } from "@contratados-rpg/shared/dtos/pagina-caderno";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import type { Socket } from "socket.io";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { obterUsuarioConexao, type EntradaSalaResultado } from "../../../core/gateway/conexao";
import {
    salaCampanha, salaCampanhaEspectador, salaCampanhaMestre, salaCampanhaUsuario,
} from "../../../core/gateway/salas";
import { CampanhaService } from "../services/campanha.service";

/**
 * Entrada e saída das salas da campanha, e a presença do Caderno do Esquadrão. Divide a conexão com o
 * `CampanhaGateway`, que emite os avisos.
 */
@WebSocketGateway()
export class CampanhaSalaGateway {
    constructor(
        private readonly campanhaService: CampanhaService,
        private readonly campanhaGateway: CampanhaGateway,
        private readonly avisosInternos: AvisosInternos,
    ) {}

    /**
     * Só membros entram (§14), cada papel nas salas dele:
     * - o espectador, numa sala própria (m8-02), que só recebe o que é mandado às duas;
     * - mestre e jogador, na sala cheia e na sala do usuário, para onde vai o item "Só eu vejo" do
     *   quadro. O espectador não vê item privado, nem um que tenha escrito quando jogava;
     * - o mestre, também na sala dele, a única que recebe rolagem `PRIVADA` (m3-27).
     */
    @SubscribeMessage("campanha:entrar")
    async entrar(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: CampanhaRecuperarDto,
    ): Promise<EntradaSalaResultado> {
        const usuario = obterUsuarioConexao(cliente);
        if (!usuario) return { sucesso: false };

        let membro: CampanhaMembroInternoRecuperadoDto;
        try {
            membro = await this.campanhaService.validarAcessoSalaCampanha({ id: dto.id }, usuario);
        } catch {
            return { sucesso: false };
        }

        if (membro.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) {
            await cliente.join(salaCampanhaEspectador(dto.id));
            return { sucesso: true };
        }

        await cliente.join(salaCampanha(dto.id));
        if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            await cliente.join(salaCampanhaMestre(dto.id));
        }
        await cliente.join(salaCampanhaUsuario(dto.id, usuario.sub));
        return { sucesso: true };
    }

    /** Sai de todas as salas que a campanha pode usar, sem consultar permissão. */
    @SubscribeMessage("campanha:sair")
    async sair(
        @ConnectedSocket() cliente: Socket, @MessageBody() dto: CampanhaSalaSairDto,
    ): Promise<void> {
        const usuario = obterUsuarioConexao(cliente);
        this.campanhaGateway.anunciarSaidaDoQuadro(cliente, dto.id);

        await Promise.all([
            ...(usuario ? [cliente.leave(salaCampanhaUsuario(dto.id, usuario.sub))] : []),
            cliente.leave(salaCampanha(dto.id)),
            cliente.leave(salaCampanhaMestre(dto.id)),
            cliente.leave(salaCampanhaEspectador(dto.id)),
        ]);
        await this.avisosInternos.avisar("conexaoSaiu", { conexaoId: cliente.id, campanhaId: dto.id });
    }

    /**
     * Repassa cursor, seleção e identidade do Caderno do Esquadrão (P-039). Nada é lido nem gravado, então
     * não é a escrita que a proibição #25 veda.
     *
     * A presença pode chegar antes de `campanha:entrar` terminar, porque o cliente não espera. Nesse caso a
     * permissão é conferida aqui, e a conexão entra na sala do papel dela.
     */
    @SubscribeMessage("caderno-esquadrao:presenca")
    async retransmitirPresencaEsquadrao(
        @ConnectedSocket() cliente: Socket, @MessageBody() evento: PaginaCadernoEsquadraoPresencaDto,
    ): Promise<void> {
        const usuario = obterUsuarioConexao(cliente);
        if (!usuario) return;

        const salaMembro = salaCampanha(evento.campanhaId);
        const salaEspectador = salaCampanhaEspectador(evento.campanhaId);
        let sala = [salaMembro, salaEspectador].find((nome) => cliente.rooms.has(nome));

        if (!sala) {
            let membro: CampanhaMembroInternoRecuperadoDto;
            try {
                membro = await this.campanhaService.validarAcessoSalaCampanha(
                    { id: evento.campanhaId }, usuario,
                );
            } catch {
                return;
            }
            sala = membro.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR ? salaEspectador : salaMembro;
            await cliente.join(sala);
        }
        cliente.to(sala).emit("caderno-esquadrao:presenca", evento);
    }
}
