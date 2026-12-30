import {
    Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query,
} from "@nestjs/common";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioAutenticadoDto,
    UsuarioCriadoDto,
    UsuarioImpersonarDto,
    UsuarioListadosDto,
    UsuarioListarDto,
    UsuarioPerfilAlteradoDto,
    UsuarioPerfilAlterarDto,
    UsuarioReativadoDto,
    UsuarioRecuperadoDto,
    UsuarioSenhaAlteradaDto,
    UsuarioSenhaAlterarDto,
    UsuarioSenhaResetadaDto,
    UsuarioSenhaResetarDto,
    UsuarioTipoAlteradoDto,
    UsuarioTipoAlterarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { ActiveUser, TiposPermitidos } from "../../core/decorators";
import { LerQuery } from "../../core/generico";
import { DocumentarController } from "../../core/openapi";
import type { JwtPayload } from "../../core/sessao/jwt-payload.interface";
import { UsuarioService } from "./usuario.service";

@Controller("usuario")
@DocumentarController("Usuários")
@TiposPermitidos(TipoUsuarioEnum.ADMIN)
export class UsuarioController {
    constructor(private readonly usuarioService: UsuarioService) {}

    // ── A própria conta ─────────────────────────────────────────────────

    @Get("perfil")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async recuperarPerfil(@ActiveUser() usuarioAtivo: JwtPayload): Promise<UsuarioRecuperadoDto> {
        const usuarioRecuperado = await this.usuarioService.recuperar(
            { id: usuarioAtivo.sub }, usuarioAtivo,
        );
        return usuarioRecuperado;
    }

    @Patch("perfil")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async alterarPerfil(
        @Body() dto: UsuarioPerfilAlterarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioPerfilAlteradoDto> {
        const usuarioAlterado = await this.usuarioService.alterar(
            { ...dto, id: usuarioAtivo.sub }, usuarioAtivo,
        );
        return usuarioAlterado;
    }

    @Patch("senha")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async alterarSenha(
        @Body() dto: UsuarioSenhaAlterarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioSenhaAlteradaDto> {
        const usuarioAlterado = await this.usuarioService.alterarSenha(dto, usuarioAtivo);
        return usuarioAlterado;
    }

    @Delete()
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    async excluirConta(@ActiveUser() usuarioAtivo: JwtPayload): Promise<void> {
        await this.usuarioService.excluir({ id: usuarioAtivo.sub }, usuarioAtivo);
    }

    // ── A gestão de contas ──────────────────────────────────────────────

    @Get("admin")
    async listar(
        @Query(new LerQuery<UsuarioListarDto>()) dto: UsuarioListarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioListadosDto> {
        const usuariosListados = await this.usuarioService.listar(dto, usuarioAtivo);
        return usuariosListados;
    }

    @Post("admin")
    async criar(
        @Body() dto: UsuarioAdministrativoCriarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioCriadoDto> {
        const usuarioCriado = await this.usuarioService.criar<UsuarioAdministrativoCriarDto>(
            dto, usuarioAtivo,
        );
        return usuarioCriado;
    }

    @Patch("admin/:id")
    async alterar(
        @Param("id", ParseIntPipe) id: number, @Body() dto: UsuarioPerfilAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioPerfilAlteradoDto> {
        const usuarioAlterado = await this.usuarioService.alterar({ ...dto, id }, usuarioAtivo);
        return usuarioAlterado;
    }

    @Delete("admin/:id")
    async excluir(
        @Param("id", ParseIntPipe) id: number, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        await this.usuarioService.excluirAdministrativo({ id }, usuarioAtivo);
    }

    @Patch("admin/:id/reativar")
    async reativar(
        @Param("id", ParseIntPipe) id: number, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioReativadoDto> {
        const usuarioReativado = await this.usuarioService.reativar({ id }, usuarioAtivo);
        return usuarioReativado;
    }

    @Patch("admin/:id/tipo")
    async alterarTipo(
        @Param("id", ParseIntPipe) id: number, @Body() dto: UsuarioTipoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioTipoAlteradoDto> {
        const usuarioAlterado = await this.usuarioService.alterarTipo({ ...dto, id }, usuarioAtivo);
        return usuarioAlterado;
    }

    @Patch("admin/:id/senha")
    async resetarSenha(
        @Param("id", ParseIntPipe) id: number, @Body() dto: UsuarioSenhaResetarDto,
    ): Promise<UsuarioSenhaResetadaDto> {
        const usuarioAlterado = await this.usuarioService.resetarSenha({ ...dto, id });
        return usuarioAlterado;
    }

    @Post("admin/impersonar")
    async impersonar(
        @Body() dto: UsuarioImpersonarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioAutenticadoDto> {
        const usuarioAutenticado = await this.usuarioService.impersonar(dto, usuarioAtivo);
        return usuarioAutenticado;
    }
}
