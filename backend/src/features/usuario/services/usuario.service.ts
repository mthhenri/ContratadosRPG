import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioExcluirDto,
    UsuarioInternoRecuperadoDto,
    UsuarioLoginValidarDto,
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
import { SituacaoEnum, TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { BusinessException } from "../../../core/exceptions";
import { GenericService, validarEstrutura } from "../../../core/generics";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { Transactional } from "../../../database/transactional.decorator";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import type { USUARIO } from "../entities/usuario.entidade";
import { UsuarioRepository } from "../repositories/usuario.repository";

@Injectable()
export class UsuarioService extends GenericService<typeof USUARIO> {
    constructor(
        private readonly usuarioRepository: UsuarioRepository,
        private readonly campanhaRepository: CampanhaRepository,
    ) {
        super(usuarioRepository);
    }

    // ── Regras de negócio ───────────────────────────────────────────────

    protected override async criarCustom(dto: UsuarioAdministrativoCriarDto) {
        // O login não pode ser de outra conta.
        await this.validarLoginLivre(dto);

        // A senha nunca é gravada como veio.
        const senha = await bcrypt.hash(dto.senha, 10);

        // Toda conta nova começa na primeira versão de token.
        const usuario = { ...dto, senha, tokenVersao: 1 };

        return usuario;
    }

    protected override async alterarCustom(dto: UsuarioPerfilInternoAlterarDto) {
        // O login pode continuar sendo o da própria conta.
        await this.validarLoginLivre(dto);

        return dto;
    }

    protected override async excluirCustom(
        _dto: UsuarioExcluirDto,
        usuario: UsuarioRecuperadoDto,
    ) {
        // O sistema não fica sem administrador.
        await this.validarAdminRestante(usuario);

        // Nenhuma campanha fica sem mestre.
        await this.validarMestre(usuario);
    }

    /** Enquanto a conta esteve excluída, outra pessoa pode ter ficado com o login dela. */
    protected override async reativarCustom(
        _dto: UsuarioReativarDto,
        usuario: UsuarioRecuperadoDto,
    ) {
        await this.validarLoginLivre({ login: usuario.login });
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
    @Transactional()
    async alterarTipo(
        dto: UsuarioTipoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<UsuarioTipoAlteradoDto> {
        // Só o que o DTO declara segue adiante.
        const valido = validarEstrutura<UsuarioTipoAlterarDto>(dto);

        // Ninguém troca o próprio tipo.
        const usuario = await this.recuperar({ id: valido.id }, usuarioAtivo);
        if (usuario.id === usuarioAtivo.sub) {
            throw new BusinessException("Não é permitido alterar o próprio tipo pela gestão");
        }

        // Rebaixar um administrador não pode deixar o sistema sem nenhum.
        if (valido.tipo !== TipoUsuarioEnum.ADMIN) await this.validarAdminRestante(usuario);

        // A sessão antiga cai.
        await this.usuarioRepository.revogarTokens({ id: valido.id });

        // A gravação.
        const usuarioAlterado = await this.usuarioRepository.alterar<UsuarioTipoAlteradoDto>(valido);

        return usuarioAlterado;
    }

    /** A pessoa troca a própria senha, dizendo a atual. */
    @Transactional()
    async alterarSenha(
        dto: UsuarioSenhaAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<UsuarioSenhaAlteradaDto> {
        const valido = validarEstrutura<UsuarioSenhaAlterarDto>(dto);

        // O registro com o hash da senha atual.
        const id = usuarioAtivo.sub;
        const usuario = await this.recuperar<UsuarioRecuperarDto, UsuarioInternoRecuperadoDto>(
            { id }, usuarioAtivo,
        );

        // A senha atual tem de conferir.
        const confere = await bcrypt.compare(valido.senhaAtual, usuario.senha);
        if (!confere) throw new BusinessException("Senha atual incorreta");

        // A gravação.
        const senha = await bcrypt.hash(valido.novaSenha, 10);
        const usuarioAlterado = await this.usuarioRepository.alterar<UsuarioSenhaAlteradaDto>(
            { id, senha },
        );

        return usuarioAlterado;
    }

    /** Troca a senha de outra pessoa e desconecta a conta dela. */
    @Transactional()
    async resetarSenha(dto: UsuarioSenhaResetarDto): Promise<UsuarioSenhaResetadaDto> {
        const valido = validarEstrutura<UsuarioSenhaResetarDto>(dto);

        // A senha nova.
        const senha = await bcrypt.hash(valido.novaSenha, 10);
        const usuario = await this.usuarioRepository.alterar<UsuarioSenhaResetadaDto>(
            { id: valido.id, senha },
        );

        // A sessão antiga cai.
        await this.usuarioRepository.revogarTokens({ id: valido.id });

        return usuario;
    }

    /** A segurança de toda rota usa isto. A conta excluída também volta, para ser recusada. */
    async recuperarSessao(dto: UsuarioSessaoRecuperarDto): Promise<UsuarioSessaoDto | null> {
        const usuarioSessao = await this.usuarioRepository.recuperar<UsuarioSessaoDto>(
            { id: dto.id, situacao: SituacaoEnum.TODOS },
        );

        return usuarioSessao;
    }

    // ── Validações ──────────────────────────────────────────────────────

    private async validarLoginLivre(dto: UsuarioLoginValidarDto): Promise<void> {
        const dono = await this.usuarioRepository.recuperar({ login: dto.login });
        if (dono && dono.id !== dto.id) throw new BusinessException("Login já está em uso");
    }

    private async validarAdminRestante(usuario: UsuarioRecuperadoDto): Promise<void> {
        if (usuario.tipo !== TipoUsuarioEnum.ADMIN) return;

        const admins = await this.usuarioRepository.contar({ tipo: TipoUsuarioEnum.ADMIN });
        if (admins < 2) {
            throw new BusinessException("O sistema deve manter ao menos um administrador ativo");
        }
    }

    private async validarMestre(usuario: UsuarioRecuperadoDto): Promise<void> {
        const campanhas = await this.campanhaRepository.listarComoMestre({ usuarioId: usuario.id });
        if (campanhas.length === 0) return;

        const nomes = campanhas.map((campanha) => campanha.nome).join(", ");
        throw new BusinessException(
            `Não dá para excluir a conta de quem é mestre de campanha: ${nomes}. ` +
            "Exclua cada uma ou transfira o mestre para outra pessoa.",
        );
    }
}
