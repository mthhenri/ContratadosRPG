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
    recuperarPerfil(@ActiveUser() usuarioAtivo: JwtPayload): Promise<UsuarioRecuperadoDto> {
        return this.usuarioService.recuperar({ id: usuarioAtivo.sub }, usuarioAtivo);
    }

    @Patch("perfil")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    alterarPerfil(
        @Body() dto: UsuarioPerfilAlterarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioPerfilAlteradoDto> {
        return this.usuarioService.alterar({ ...dto, id: usuarioAtivo.sub }, usuarioAtivo);
    }

    @Patch("senha")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    alterarSenha(
        @Body() dto: UsuarioSenhaAlterarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioSenhaAlteradaDto> {
        return this.usuarioService.alterarSenha(dto, usuarioAtivo);
    }

    @Delete()
    @TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER)
    excluirConta(@ActiveUser() usuarioAtivo: JwtPayload): Promise<void> {
        return this.usuarioService.excluir({ id: usuarioAtivo.sub }, usuarioAtivo);
    }

    // ── A gestão de contas ──────────────────────────────────────────────

    @Get("admin")
    listar(
        @Query(new LerQuery<UsuarioListarDto>()) dto: UsuarioListarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioListadosDto> {
        return this.usuarioService.listar(dto, usuarioAtivo);
    }

    @Post("admin")
    criar(
        @Body() dto: UsuarioAdministrativoCriarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioCriadoDto> {
        return this.usuarioService.criar<UsuarioAdministrativoCriarDto>(dto, usuarioAtivo);
    }

    @Patch("admin/:id")
    alterar(
        @Param("id", ParseIntPipe) id: number, @Body() dto: UsuarioPerfilAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioPerfilAlteradoDto> {
        return this.usuarioService.alterar({ ...dto, id }, usuarioAtivo);
    }

    @Delete("admin/:id")
    excluir(
        @Param("id", ParseIntPipe) id: number, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        return this.usuarioService.excluirAdministrativo({ id }, usuarioAtivo);
    }

    @Patch("admin/:id/reativar")
    reativar(
        @Param("id", ParseIntPipe) id: number, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioReativadoDto> {
        return this.usuarioService.reativar({ id }, usuarioAtivo);
    }

    @Patch("admin/:id/tipo")
    alterarTipo(
        @Param("id", ParseIntPipe) id: number, @Body() dto: UsuarioTipoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioTipoAlteradoDto> {
        return this.usuarioService.alterarTipo({ ...dto, id }, usuarioAtivo);
    }

    @Patch("admin/:id/senha")
    resetarSenha(
        @Param("id", ParseIntPipe) id: number, @Body() dto: UsuarioSenhaResetarDto,
    ): Promise<UsuarioSenhaResetadaDto> {
        return this.usuarioService.resetarSenha({ ...dto, id });
    }

    @Post("admin/impersonar")
    impersonar(
        @Body() dto: UsuarioImpersonarDto, @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioAutenticadoDto> {
        return this.usuarioService.impersonar(dto, usuarioAtivo);
    }
}
