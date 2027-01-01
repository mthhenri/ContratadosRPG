import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioAutenticadoDto,
    UsuarioAutenticarDto,
    UsuarioCriadoDto,
    UsuarioCriarDto,
    UsuarioInternoRecuperadoDto,
    UsuarioLoginRecuperarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { BusinessException } from "../../../core/exceptions";
import { SessionTokenService } from "../../../core/session/session-token.service";
import { validarEstrutura } from "../../../core/generics";
import { UsuarioRepository } from "../../usuario/repositories/usuario.repository";
import { UsuarioService } from "../../usuario/services/usuario.service";

/** A mesma para login que não existe e senha errada: não revela qual dos dois falhou. */
const MENSAGEM_CREDENCIAIS_INVALIDAS = "Login ou senha inválidos";

/**
 * Regras de autenticação (SYSTEM.SPEC §12): registro com senha encriptada (bcrypt),
 * validação de duplicidade de login e login com emissão de JWT. Toda a inteligência vive
 * aqui — a controller apenas repassa (proibição #2). As queries de usuário vêm do
 * `UsuarioRepository` (módulo dono — proibição #23).
 */
@Injectable()
export class AutenticacaoService {
    constructor(
        private readonly usuarioRepository: UsuarioRepository,
        private readonly usuarioService: UsuarioService,
        private readonly sessionTokenService: SessionTokenService,
    ) {}

    /**
     * Registra um novo usuário: recusa login duplicado, encripta a senha com bcrypt e
     * persiste. Retorna os dados públicos do usuário criado — **sem** a senha.
     */
    async criarUsuario(dto: UsuarioCriarDto): Promise<UsuarioCriadoDto> {
        // Quem se registra sozinho entra como conta normal: o tipo não vem do pedido.
        const usuarioAdministrativoCriarDto: UsuarioAdministrativoCriarDto = {
            login: dto.login,
            senha: dto.senha,
            nome: dto.nome,
            tipo: TipoUsuarioEnum.NORMAL,
        };

        const usuario = await this.usuarioService.criar(usuarioAdministrativoCriarDto, null);

        return usuario;
    }

    /** Autentica um usuário pelo login e senha e retorna um JWT + os dados básicos. */
    async autenticarUsuario(dto: UsuarioAutenticarDto): Promise<UsuarioAutenticadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<UsuarioAutenticarDto>(dto);

        // A conta do login.
        const usuarioLoginRecuperarDto: UsuarioLoginRecuperarDto = {
            login: dto.login,
        };

        const usuario =
            await this.usuarioRepository.recuperar<UsuarioInternoRecuperadoDto>(usuarioLoginRecuperarDto);
        if (!usuario) throw new BusinessException(MENSAGEM_CREDENCIAIS_INVALIDAS);

        // A senha tem de conferir.
        const senhaConfere = await bcrypt.compare(dto.senha, usuario.senha);
        if (!senhaConfere) throw new BusinessException(MENSAGEM_CREDENCIAIS_INVALIDAS);

        // A sessão.
        const sessao = this.sessionTokenService.emitirSessao(usuario);

        return sessao;
    }
}
