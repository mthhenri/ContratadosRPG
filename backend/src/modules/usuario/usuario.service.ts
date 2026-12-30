import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioAutenticadoDto,
    UsuarioCriarDto,
    UsuarioExcluirDto,
    UsuarioImpersonarDto,
    UsuarioInternoRecuperadoDto,
    UsuarioListarDto,
    UsuarioPerfilInternoAlterarDto,
    UsuarioReativarDto,
    UsuarioRecuperadoDto,
    UsuarioRecuperarDto,
    UsuarioSenhaAlteradaDto,
    UsuarioSenhaAlterarDto,
    UsuarioSenhaResetadaDto,
    UsuarioSenhaResetarDto,
    UsuarioSessaoDto,
    UsuarioSessaoRecuperarDto,
    UsuarioTipoAlteradoDto,
    UsuarioTipoAlterarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum, UsuarioSituacaoEnum } from "@contratados-rpg/shared/enums";
import { BusinessException } from "../../core/exceptions";
import { ServiceGenerica, validarEstrutura } from "../../core/generico";
import type { JwtPayload } from "../../core/sessao/jwt-payload.interface";
import { SessaoTokenService } from "../../core/sessao/sessao-token.service";
import { CampanhaRepository } from "../campanha/campanha.repository";
import { UsuarioImpersonacaoRepository } from "./usuario-impersonacao.repository";
import type { USUARIO } from "./usuario.entidade";
import { UsuarioRepository } from "./usuario.repository";

@Injectable()
export class UsuarioService extends ServiceGenerica<typeof USUARIO> {
    constructor(
        private readonly usuarioRepository: UsuarioRepository,
        private readonly usuarioImpersonacaoRepository: UsuarioImpersonacaoRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly sessaoTokenService: SessaoTokenService,
    ) {
        super(usuarioRepository);
    }

    // ── Regras de negócio ───────────────────────────────────────────────

    protected override listarCustom({ apenasExcluidos, ...dto }: UsuarioListarDto) {
        const filtros = apenasExcluidos
            ? { situacao: UsuarioSituacaoEnum.EXCLUIDOS, ...dto }
            : dto;
        return filtros;
    }

    /** Quem se registra sozinho não escolhe o tipo, e entra como conta normal. */
    protected override async criarCustom(dto: UsuarioAdministrativoCriarDto | UsuarioCriarDto) {
        await this.validarLoginLivre(dto.login);
        const senha = await bcrypt.hash(dto.senha, 10);
        const usuario = { tipo: TipoUsuarioEnum.NORMAL, ...dto, senha, tokenVersao: 1 };
        return usuario;
    }

    protected override async alterarCustom(dto: UsuarioPerfilInternoAlterarDto) {
        await this.validarLoginLivre(dto.login, dto.id);
        return dto;
    }

    protected override async excluirCustom(
        _dto: UsuarioExcluirDto, usuario: UsuarioRecuperadoDto,
    ) {
        await this.validarAdminRestante(usuario);
        await this.validarMestre(usuario);
    }

    /** Enquanto a conta esteve excluída, outra pessoa pode ter ficado com o login dela. */
    protected override async reativarCustom(
        _dto: UsuarioReativarDto, usuario: UsuarioRecuperadoDto,
    ) {
        await this.validarLoginLivre(usuario.login);
    }

    // ── Específicos ─────────────────────────────────────────────────────

    /** Exclui a conta de outra pessoa. A própria só sai pela tela de Perfil. */
    async excluirAdministrativo(dto: UsuarioExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        if (dto.id === usuarioAtivo.sub) {
            throw new BusinessException("Use a tela de Perfil para excluir a própria conta administrativa");
        }
        await this.excluir(dto, usuarioAtivo);
    }

    /** Muda o tipo da conta e a desconecta, para o tipo novo valer na hora. */
    async alterarTipo(
        dto: UsuarioTipoAlterarDto, usuarioAtivo: JwtPayload,
    ): Promise<UsuarioTipoAlteradoDto> {
        validarEstrutura<UsuarioTipoAlterarDto>(dto);

        const usuario = await this.recuperar(dto, usuarioAtivo);
        if (usuario.id === usuarioAtivo.sub) {
            throw new BusinessException("Não é permitido alterar o próprio tipo pela gestão");
        }
        if (dto.tipo !== TipoUsuarioEnum.ADMIN) await this.validarAdminRestante(usuario);

        await this.usuarioRepository.revogarTokens(dto);
        const usuarioAlterado = await this.usuarioRepository.alterar<UsuarioTipoAlteradoDto>(dto);
        return usuarioAlterado;
    }

    /** A pessoa troca a própria senha, dizendo a atual. */
    async alterarSenha(
        dto: UsuarioSenhaAlterarDto, usuarioAtivo: JwtPayload,
    ): Promise<UsuarioSenhaAlteradaDto> {
        validarEstrutura<UsuarioSenhaAlterarDto>(dto);

        const id = usuarioAtivo.sub;
        const usuario = await this.recuperar<UsuarioRecuperarDto, UsuarioInternoRecuperadoDto>(
            { id }, usuarioAtivo,
        );
        const confere = await bcrypt.compare(dto.senhaAtual, usuario.senha);
        if (!confere) throw new BusinessException("Senha atual incorreta");

        const senha = await bcrypt.hash(dto.novaSenha, 10);
        const usuarioAlterado = await this.usuarioRepository.alterar<UsuarioSenhaAlteradaDto>(
            { id, senha },
        );
        return usuarioAlterado;
    }

    /** Troca a senha de outra pessoa e desconecta a conta dela. */
    async resetarSenha(dto: UsuarioSenhaResetarDto): Promise<UsuarioSenhaResetadaDto> {
        validarEstrutura<UsuarioSenhaResetarDto>(dto);

        const senha = await bcrypt.hash(dto.novaSenha, 10);
        const usuario = await this.usuarioRepository.alterar<UsuarioSenhaResetadaDto>(
            { id: dto.id, senha },
        );
        await this.usuarioRepository.revogarTokens(usuario);
        return usuario;
    }

    /** O administrador entra com a conta de outra pessoa, e isso fica registrado. */
    async impersonar(
        dto: UsuarioImpersonarDto, usuarioAtivo: JwtPayload,
    ): Promise<UsuarioAutenticadoDto> {
        const usuario = await this.recuperar<UsuarioRecuperarDto, UsuarioInternoRecuperadoDto>(
            dto, usuarioAtivo,
        );
        if (usuario.id === usuarioAtivo.sub) {
            throw new BusinessException("Não é permitido logar como a própria conta");
        }

        await this.usuarioImpersonacaoRepository.registrar({
            adminOrigemId: usuarioAtivo.sub,
            usuarioAlvoId: usuario.id,
        });
        const usuarioAutenticado = this.sessaoTokenService.emitirSessao(usuario);
        return usuarioAutenticado;
    }

    /** A segurança de toda rota usa isto. A conta excluída também volta, para ser recusada. */
    async recuperarSessao({ id }: UsuarioSessaoRecuperarDto): Promise<UsuarioSessaoDto | null> {
        const usuarioSessao = await this.usuarioRepository.recuperar<UsuarioSessaoDto>(
            { id, situacao: UsuarioSituacaoEnum.TODOS },
        );
        return usuarioSessao;
    }

    // ── Validações ──────────────────────────────────────────────────────

    private async validarLoginLivre(login: string, id?: number): Promise<void> {
        const dono = await this.usuarioRepository.recuperar({ login });
        if (dono && dono.id !== id) throw new BusinessException("Login já está em uso");
    }

    private async validarAdminRestante({ tipo }: UsuarioRecuperadoDto): Promise<void> {
        if (tipo !== TipoUsuarioEnum.ADMIN) return;

        const admins = await this.usuarioRepository.contar({ tipo });
        if (admins < 2) {
            throw new BusinessException("O sistema deve manter ao menos um administrador ativo");
        }
    }

    private async validarMestre({ id }: UsuarioRecuperadoDto): Promise<void> {
        const campanhas = await this.campanhaRepository.listarComoMestre({ usuarioId: id });
        if (campanhas.length === 0) return;

        const nomes = campanhas.map((campanha) => campanha.nome).join(", ");
        throw new BusinessException(
            `Não dá para excluir a conta de quem é mestre de campanha: ${nomes}. ` +
            "Exclua cada uma ou transfira o mestre para outra pessoa.",
        );
    }
}
