import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioExcluirDto,
    UsuarioLoginRecuperarDto,
    UsuarioInternoCriarDto,
    UsuarioInternoRecuperadoDto,
    UsuarioLoginValidarDto,
    UsuarioPerfilInternoAlterarDto,
    UsuarioReativarDto,
    UsuarioRecuperadoDto,
    UsuarioRecuperarDto,
    UsuarioSenhaAlteradaDto,
    UsuarioSenhaAlterarDto,
    UsuarioSenhaInternoAlterarDto,
    UsuarioSenhaResetadaDto,
    UsuarioSenhaResetarDto,
    UsuarioSessaoDto,
    UsuarioSessaoInternoRecuperarDto,
    UsuarioSessaoRecuperarDto,
    UsuarioTipoAlteradoDto,
    UsuarioTipoAlterarDto,
    UsuarioTipoContarDto,
    UsuarioTokenRevogarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { SituacaoEnum, TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import type { CampanhaMestreInternoListarDto } from "@contratados-rpg/shared/dtos/campanha";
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
        const senhaCriptografada = await bcrypt.hash(dto.senha, 10);

        // A conta como vai ser gravada. Toda conta nova começa na primeira versão de token.
        const usuarioInternoCriarDto: UsuarioInternoCriarDto = {
            login: dto.login,
            senha: senhaCriptografada,
            nome: dto.nome,
            tipo: dto.tipo,
            tokenVersao: 1,
        };

        return usuarioInternoCriarDto;
    }

    protected override async alterarCustom(dto: UsuarioPerfilInternoAlterarDto) {
        // O login pode continuar sendo o da própria conta.
        await this.validarLoginLivre(dto);

        return dto;
    }

    protected override async excluirCustom(_dto: UsuarioExcluirDto, usuario: UsuarioRecuperadoDto) {
        // O sistema não fica sem administrador.
        await this.validarAdminRestante(usuario);

        // Nenhuma campanha fica sem mestre.
        await this.validarMestre(usuario);
    }

    /** Enquanto a conta esteve excluída, outra pessoa pode ter ficado com o login dela. */
    protected override async reativarCustom(_dto: UsuarioReativarDto, usuario: UsuarioRecuperadoDto) {
        const usuarioLoginValidarDto: UsuarioLoginValidarDto = {
            login: usuario.login,
        };

        await this.validarLoginLivre(usuarioLoginValidarDto);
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
    async alterarTipo(dto: UsuarioTipoAlterarDto, usuarioAtivo: JwtPayload): Promise<UsuarioTipoAlteradoDto> {
        // Só o que o DTO declara segue adiante.
        const valido = validarEstrutura<UsuarioTipoAlterarDto>(dto);

        // Ninguém troca o próprio tipo.
        const usuarioRecuperarDto: UsuarioRecuperarDto = {
            id: valido.id,
        };

        const usuario = await this.recuperar(usuarioRecuperarDto, usuarioAtivo);
        if (usuario.id === usuarioAtivo.sub) {
            throw new BusinessException("Não é permitido alterar o próprio tipo pela gestão");
        }

        // Rebaixar um administrador não pode deixar o sistema sem nenhum.
        if (valido.tipo !== TipoUsuarioEnum.ADMIN) await this.validarAdminRestante(usuario);

        // A sessão antiga cai.
        const usuarioTokenRevogarDto: UsuarioTokenRevogarDto = {
            id: valido.id,
        };

        await this.usuarioRepository.revogarTokens(usuarioTokenRevogarDto);

        // A gravação.
        const usuarioAlterado = await this.usuarioRepository.alterar<UsuarioTipoAlteradoDto>(valido);

        return usuarioAlterado;
    }

    /** A pessoa troca a própria senha, dizendo a atual. */
    @Transactional()
    async alterarSenha(dto: UsuarioSenhaAlterarDto, usuarioAtivo: JwtPayload): Promise<UsuarioSenhaAlteradaDto> {
        // Só o que o DTO declara segue adiante.
        const valido = validarEstrutura<UsuarioSenhaAlterarDto>(dto);

        // O registro com o hash da senha atual.
        const usuarioRecuperarDto: UsuarioRecuperarDto = {
            id: usuarioAtivo.sub,
        };

        const usuario = await this.recuperar<UsuarioRecuperarDto, UsuarioInternoRecuperadoDto>(
            usuarioRecuperarDto,
            usuarioAtivo,
        );

        // A senha atual tem de conferir.
        const confere = await bcrypt.compare(valido.senhaAtual, usuario.senha);
        if (!confere) throw new BusinessException("Senha atual incorreta");

        // A senha nova, criptografada.
        const senhaCriptografada = await bcrypt.hash(valido.novaSenha, 10);
        const usuarioSenhaInternoAlterarDto: UsuarioSenhaInternoAlterarDto = {
            id: usuarioAtivo.sub,
            senha: senhaCriptografada,
        };

        // A gravação.
        const usuarioAlterado =
            await this.usuarioRepository.alterar<UsuarioSenhaAlteradaDto>(usuarioSenhaInternoAlterarDto);

        return usuarioAlterado;
    }

    /** Troca a senha de outra pessoa e desconecta a conta dela. */
    @Transactional()
    async resetarSenha(dto: UsuarioSenhaResetarDto): Promise<UsuarioSenhaResetadaDto> {
        // Só o que o DTO declara segue adiante.
        const valido = validarEstrutura<UsuarioSenhaResetarDto>(dto);

        // A senha nova, criptografada.
        const senhaCriptografada = await bcrypt.hash(valido.novaSenha, 10);
        const usuarioSenhaInternoAlterarDto: UsuarioSenhaInternoAlterarDto = {
            id: valido.id,
            senha: senhaCriptografada,
        };

        // A gravação.
        const usuario = await this.usuarioRepository.alterar<UsuarioSenhaResetadaDto>(usuarioSenhaInternoAlterarDto);

        // A sessão antiga cai.
        const usuarioTokenRevogarDto: UsuarioTokenRevogarDto = {
            id: valido.id,
        };

        await this.usuarioRepository.revogarTokens(usuarioTokenRevogarDto);

        return usuario;
    }

    /** A segurança de toda rota usa isto. A conta excluída também volta, para ser recusada. */
    async recuperarSessao(dto: UsuarioSessaoRecuperarDto): Promise<UsuarioSessaoDto | null> {
        const usuarioSessaoInternoRecuperarDto: UsuarioSessaoInternoRecuperarDto = {
            id: dto.id,
            situacao: SituacaoEnum.TODOS,
        };

        const usuarioSessao = await this.usuarioRepository.recuperar<UsuarioSessaoDto>(
            usuarioSessaoInternoRecuperarDto,
        );

        return usuarioSessao;
    }

    // ── Validações ──────────────────────────────────────────────────────

    private async validarLoginLivre(dto: UsuarioLoginValidarDto): Promise<void> {
        const usuarioLoginRecuperarDto: UsuarioLoginRecuperarDto = {
            login: dto.login,
        };

        const dono = await this.usuarioRepository.recuperar(usuarioLoginRecuperarDto);
        if (dono && dono.id !== dto.id) throw new BusinessException("Login já está em uso");
    }

    private async validarAdminRestante(usuario: UsuarioRecuperadoDto): Promise<void> {
        if (usuario.tipo !== TipoUsuarioEnum.ADMIN) return;

        const usuarioTipoContarDto: UsuarioTipoContarDto = {
            tipo: TipoUsuarioEnum.ADMIN,
        };

        const admins = await this.usuarioRepository.contar(usuarioTipoContarDto);
        if (admins < 2) {
            throw new BusinessException("O sistema deve manter ao menos um administrador ativo");
        }
    }

    private async validarMestre(usuario: UsuarioRecuperadoDto): Promise<void> {
        const campanhaMestreInternoListarDto: CampanhaMestreInternoListarDto = {
            usuarioId: usuario.id,
        };

        const campanhas = await this.campanhaRepository.listarComoMestre(campanhaMestreInternoListarDto);
        if (campanhas.length === 0) return;

        const nomesCampanhas: string[] = [];
        for (const campanha of campanhas) {
            nomesCampanhas.push(campanha.nome);
        }

        const nomes = nomesCampanhas.join(", ");
        throw new BusinessException(
            `Não dá para excluir a conta de quem é mestre de campanha: ${nomes}. ` +
                "Exclua cada uma ou transfira o mestre para outra pessoa.",
        );
    }
}
