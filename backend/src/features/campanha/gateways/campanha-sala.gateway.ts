import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type {
    CampanhaMembroInternoRecuperadoDto,
    CampanhaRecuperarDto,
    CampanhaSalaSairDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type { DocumentoLeituraConexaoInternoRemoverDto } from "@contratados-rpg/shared/dtos/documento";
import type { PaginaCadernoEsquadraoPresencaDto } from "@contratados-rpg/shared/dtos/pagina-caderno";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import type { Socket } from "socket.io";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { obterUsuarioConexao, type EntradaSalaResultado } from "../../../core/gateway/conexao";
import {
    salaCampanha,
    salaCampanhaEspectador,
    salaCampanhaMestre,
    salaCampanhaUsuario,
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
        @ConnectedSocket() cliente: Socket,
        @MessageBody() dto: CampanhaRecuperarDto,
    ): Promise<EntradaSalaResultado> {
        // Conexão sem usuário não entra.
        const recusada: EntradaSalaResultado = {
            sucesso: false,
        };
        const usuario = obterUsuarioConexao(cliente);

        if (!usuario) {
            return recusada;
        }

        // Quem não é membro não entra em sala nenhuma.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };
        let membro: CampanhaMembroInternoRecuperadoDto;

        try {
            membro = await this.campanhaService.validarAcessoSalaCampanha(campanhaRecuperarDto, usuario);
        } catch {
            return recusada;
        }

        const aceita: EntradaSalaResultado = {
            sucesso: true,
        };

        // O espectador tem a sala dele, e só ela.
        if (membro.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR) {
            await cliente.join(salaCampanhaEspectador(dto.id));

            return aceita;
        }

        // Mestre e jogador: a sala cheia e a do usuário; o mestre, também a dele.
        await cliente.join(salaCampanha(dto.id));

        if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            await cliente.join(salaCampanhaMestre(dto.id));
        }

        await cliente.join(salaCampanhaUsuario(dto.id, usuario.sub));

        return aceita;
    }

    /** Sai de todas as salas que a campanha pode usar, sem consultar permissão. */
    @SubscribeMessage("campanha:sair")
    async sair(@ConnectedSocket() cliente: Socket, @MessageBody() dto: CampanhaSalaSairDto): Promise<void> {
        // Quem sai some do quadro dos outros.
        const usuario = obterUsuarioConexao(cliente);

        this.campanhaGateway.anunciarSaidaDoQuadro(cliente, dto.id);

        // A sala do usuário, quando se sabe quem é, e as três da campanha.
        if (usuario) {
            await cliente.leave(salaCampanhaUsuario(dto.id, usuario.sub));
        }

        await cliente.leave(salaCampanha(dto.id));
        await cliente.leave(salaCampanhaMestre(dto.id));
        await cliente.leave(salaCampanhaEspectador(dto.id));

        // E deixa de constar como leitor dos documentos.
        const documentoLeituraConexaoInternoRemoverDto: DocumentoLeituraConexaoInternoRemoverDto = {
            conexaoId: cliente.id,
            campanhaId: dto.id,
        };

        await this.avisosInternos.avisar("conexaoSaiu", documentoLeituraConexaoInternoRemoverDto);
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
        @ConnectedSocket() cliente: Socket,
        @MessageBody() evento: PaginaCadernoEsquadraoPresencaDto,
    ): Promise<void> {
        // Conexão sem usuário não repassa presença.
        const usuario = obterUsuarioConexao(cliente);

        if (!usuario) {
            return;
        }

        // A sala em que a conexão já está.
        const salaMembro = salaCampanha(evento.campanhaId);
        const salaEspectador = salaCampanhaEspectador(evento.campanhaId);
        let sala: string | null = null;

        if (cliente.rooms.has(salaMembro)) {
            sala = salaMembro;
        } else if (cliente.rooms.has(salaEspectador)) {
            sala = salaEspectador;
        }

        // Ainda em nenhuma: confere a permissão e entra na do papel.
        if (!sala) {
            const campanhaRecuperarDto: CampanhaRecuperarDto = {
                id: evento.campanhaId,
            };
            let membro: CampanhaMembroInternoRecuperadoDto;

            try {
                membro = await this.campanhaService.validarAcessoSalaCampanha(campanhaRecuperarDto, usuario);
            } catch {
                return;
            }

            sala = membro.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR ? salaEspectador : salaMembro;
            await cliente.join(sala);
        }

        // Aos outros da sala, sem voltar a quem mandou.
        cliente.to(sala).emit("caderno-esquadrao:presenca", evento);
    }
}
