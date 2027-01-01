import { Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioCriadoDto,
    UsuarioExcluirDto,
    UsuarioListadosDto,
    UsuarioListarDto,
    UsuarioPerfilAlteradoDto,
    UsuarioPerfilAlterarDto,
    UsuarioPerfilInternoAlterarDto,
    UsuarioReativarDto,
    UsuarioReativadoDto,
    UsuarioRecuperadoDto,
    UsuarioRecuperarDto,
    UsuarioSenhaAlteradaDto,
    UsuarioSenhaAlterarDto,
    UsuarioSenhaResetadaDto,
    UsuarioSenhaResetarDto,
    UsuarioTipoAlteradoDto,
    UsuarioTipoAlterarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { ActiveUser, BodyOrEmpty, TiposPermitidos } from "../../../core/decorators";
import { ReadQuery } from "../../../core/generics";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { UsuarioService } from "../services/usuario.service";

@Controller("usuario")
@DocumentarController("Usuários")
@TiposPermitidos(TipoUsuarioEnum.ADMIN)
export class UsuarioController {
    constructor(private readonly usuarioService: UsuarioService) {}

    // ── A própria conta ─────────────────────────────────────────────────

    @Get("perfil")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async recuperarPerfil(@ActiveUser() usuarioAtivo: JwtPayload): Promise<UsuarioRecuperadoDto> {
        const usuarioRecuperarDto: UsuarioRecuperarDto = {
            id: usuarioAtivo.sub,
        };

        const usuarioRecuperado = await this.usuarioService.recuperar(usuarioRecuperarDto, usuarioAtivo);
        return usuarioRecuperado;
    }

    @Patch("perfil")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async alterarPerfil(
        @BodyOrEmpty() dto: UsuarioPerfilAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioPerfilAlteradoDto> {
        const usuarioPerfilInternoAlterarDto: UsuarioPerfilInternoAlterarDto = {
            id: usuarioAtivo.sub,
            nome: dto.nome,
            login: dto.login,
        };

        const usuarioAlterado = await this.usuarioService.alterar(usuarioPerfilInternoAlterarDto, usuarioAtivo);
        return usuarioAlterado;
    }

    @Patch("senha")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async alterarSenha(
        @BodyOrEmpty() dto: UsuarioSenhaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioSenhaAlteradaDto> {
        const usuarioAlterado = await this.usuarioService.alterarSenha(dto, usuarioAtivo);
        return usuarioAlterado;
    }

    @Delete()
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async excluirConta(@ActiveUser() usuarioAtivo: JwtPayload): Promise<void> {
        const usuarioExcluirDto: UsuarioExcluirDto = {
            id: usuarioAtivo.sub,
        };

        await this.usuarioService.excluir(usuarioExcluirDto, usuarioAtivo);
    }

    // ── A gestão de contas ──────────────────────────────────────────────

    @Get("admin")
    async listar(
        @Query(new ReadQuery<UsuarioListarDto>()) dto: UsuarioListarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioListadosDto> {
        const usuariosListados = await this.usuarioService.listar(dto, usuarioAtivo);
        return usuariosListados;
    }

    @Post("admin")
    async criar(
        @BodyOrEmpty() dto: UsuarioAdministrativoCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioCriadoDto> {
        const usuarioCriado = await this.usuarioService.criar<UsuarioAdministrativoCriarDto>(dto, usuarioAtivo);
        return usuarioCriado;
    }

    @Patch("admin/:id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: UsuarioPerfilAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioPerfilAlteradoDto> {
        const usuarioPerfilInternoAlterarDto: UsuarioPerfilInternoAlterarDto = {
            id: id,
            nome: dto.nome,
            login: dto.login,
        };

        const usuarioAlterado = await this.usuarioService.alterar(usuarioPerfilInternoAlterarDto, usuarioAtivo);
        return usuarioAlterado;
    }

    @Delete("admin/:id")
    async excluir(@Param("id", ParseIntPipe) id: number, @ActiveUser() usuarioAtivo: JwtPayload): Promise<void> {
        const usuarioExcluirDto: UsuarioExcluirDto = {
            id: id,
        };

        await this.usuarioService.excluirAdministrativo(usuarioExcluirDto, usuarioAtivo);
    }

    @Patch("admin/:id/reativar")
    async reativar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioReativadoDto> {
        const usuarioReativarDto: UsuarioReativarDto = {
            id: id,
        };

        const usuarioReativado = await this.usuarioService.reativar(usuarioReativarDto, usuarioAtivo);
        return usuarioReativado;
    }

    @Patch("admin/:id/tipo")
    async alterarTipo(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: UsuarioTipoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioTipoAlteradoDto> {
        const usuarioTipoAlterarDto: UsuarioTipoAlterarDto = {
            id: id,
            tipo: dto.tipo,
        };

        const usuarioAlterado = await this.usuarioService.alterarTipo(usuarioTipoAlterarDto, usuarioAtivo);
        return usuarioAlterado;
    }

    @Patch("admin/:id/senha")
    async resetarSenha(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: UsuarioSenhaResetarDto,
    ): Promise<UsuarioSenhaResetadaDto> {
        const usuarioSenhaResetarDto: UsuarioSenhaResetarDto = {
            id: id,
            novaSenha: dto.novaSenha,
        };

        const usuarioAlterado = await this.usuarioService.resetarSenha(usuarioSenhaResetarDto);
        return usuarioAlterado;
    }
}
