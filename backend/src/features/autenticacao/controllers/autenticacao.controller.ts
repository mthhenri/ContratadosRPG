import { Controller, Post } from "@nestjs/common";
import type {
    UsuarioAutenticadoDto,
    UsuarioAutenticarDto,
    UsuarioCriadoDto,
    UsuarioCriarDto,
    UsuarioPassagemCriadaDto,
    UsuarioPassagemTrocarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { ActiveUser, BodyOrEmpty, Public } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { AutenticacaoService } from "../services/autenticacao.service";
import { PassagemService } from "../services/passagem.service";

/**
 * Endpoints de autenticação — registro, login e passagem entre os sites. Controller burra: só expõe
 * a rota, aplica `@Public()` a quem dispensa JWT (pedir a passagem exige sessão) e repassa
 * à service (proibição #2). A saída é embrulhada em `StandardResponse<T>` pelo interceptor.
 */
@Controller("autenticacao")
@DocumentarController("Autenticação")
export class AutenticacaoController {
    constructor(
        private readonly autenticacaoService: AutenticacaoService,
        private readonly passagemService: PassagemService,
    ) {}

    @Public()
    @Post("registro")
    async criarUsuario(@BodyOrEmpty() dto: UsuarioCriarDto): Promise<UsuarioCriadoDto> {
        const usuario = await this.autenticacaoService.criarUsuario(dto);

        return usuario;
    }

    @Public()
    @Post("login")
    async autenticarUsuario(@BodyOrEmpty() dto: UsuarioAutenticarDto): Promise<UsuarioAutenticadoDto> {
        const sessao = await this.autenticacaoService.autenticarUsuario(dto);

        return sessao;
    }

    @Post("passagem")
    async criarPassagem(@ActiveUser() usuarioAtivo: JwtPayload): Promise<UsuarioPassagemCriadaDto> {
        const passagem = await this.passagemService.criarPassagem(usuarioAtivo);

        return passagem;
    }

    @Public()
    @Post("passagem/trocar")
    async trocarPassagem(@BodyOrEmpty() dto: UsuarioPassagemTrocarDto): Promise<UsuarioAutenticadoDto> {
        const sessao = await this.passagemService.trocarPassagem(dto);

        return sessao;
    }
}
