import { Injectable } from "@nestjs/common";
import type {
    UsuarioAutenticadoDto,
    UsuarioImpersonacaoInternoRegistrarDto,
    UsuarioImpersonarDto,
    UsuarioInternoRecuperadoDto,
    UsuarioRecuperarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { BusinessException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { SessionTokenService } from "../../../core/session/session-token.service";
import { UsuarioService } from "../../usuario/services/usuario.service";
import { ImpersonacaoRepository } from "../repositories/impersonacao.repository";

@Injectable()
export class ImpersonacaoService {
    constructor(
        private readonly impersonacaoRepository: ImpersonacaoRepository,
        private readonly usuarioService: UsuarioService,
        private readonly sessionTokenService: SessionTokenService,
    ) {}

    /** O administrador entra com a conta de outra pessoa, e isso fica registrado. */
    async impersonar(dto: UsuarioImpersonarDto, usuarioAtivo: JwtPayload): Promise<UsuarioAutenticadoDto> {
        // A conta escolhida, que tem de existir.
        const usuario = await this.usuarioService.recuperar<UsuarioRecuperarDto, UsuarioInternoRecuperadoDto>(
            dto,
            usuarioAtivo,
        );

        // Entrar como a própria conta não faz sentido.
        if (usuario.id === usuarioAtivo.sub) {
            throw new BusinessException("Não é permitido logar como a própria conta");
        }

        // Quem entrou na conta de quem.
        const usuarioImpersonacaoInternoRegistrarDto: UsuarioImpersonacaoInternoRegistrarDto = {
            adminOrigemId: usuarioAtivo.sub,
            usuarioAlvoId: usuario.id,
        };

        await this.impersonacaoRepository.registrar(usuarioImpersonacaoInternoRegistrarDto);

        // A sessão da conta escolhida.
        const usuarioAutenticado = this.sessionTokenService.emitirSessao(usuario);

        return usuarioAutenticado;
    }
}
