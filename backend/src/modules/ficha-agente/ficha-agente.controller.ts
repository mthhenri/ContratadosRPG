import {
    Body, Controller, Get, Param, ParseIntPipe, Post, Query,
} from "@nestjs/common";
import type {
    FichaAgenteAlterarDto,
    FichaAgenteCriarDto,
    FichaAgenteRecuperadaDto,
    FichaAgenteRestaurarDto,
    FichaAgenteRevisaoDto,
    FichaAgenteRevisoesDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { ActiveUser } from "../../core/decorators";
import { DocumentarController } from "../../core/openapi";
import type { JwtPayload } from "../autenticacao/jwt-payload.interface";
import { FichaAgenteService } from "./ficha-agente.service";

/** Rotas da ficha de agente 5.0.0 (m13-05). Permissão, conferência e gravação são da service. */
@Controller("ficha/agente")
@DocumentarController("Fichas")
export class FichaAgenteController {
    constructor(private readonly fichaAgenteService: FichaAgenteService) {}

    @Post()
    criar(
        @Body() dto: FichaAgenteCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        return this.fichaAgenteService.criarFicha(dto, usuarioAtivo);
    }

    @Get(":id")
    recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        return this.fichaAgenteService.recuperarFicha({ id }, usuarioAtivo);
    }

    @Post(":id/mudancas")
    alterar(
        @Param("id", ParseIntPipe) id: number,
        @Body() dto: FichaAgenteAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        return this.fichaAgenteService.alterarFicha({ ...dto, id }, usuarioAtivo);
    }

    /** O que mudou desde uma revisão, para a tela que ficou sem conexão. */
    @Get(":id/mudancas")
    listarRevisoes(
        @Param("id", ParseIntPipe) id: number,
        @Query("depoisDe", ParseIntPipe) depoisDe: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        return this.fichaAgenteService.listarRevisoes({ id, depoisDe }, usuarioAtivo);
    }

    /** As mudanças mais novas primeiro, só para quem edita a ficha. */
    @Get(":id/historico")
    listarHistorico(
        @Param("id", ParseIntPipe) id: number,
        @Query("antesDe", new ParseIntPipe({ optional: true })) antesDe: number | undefined,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisaoDto[]> {
        return this.fichaAgenteService.listarHistorico({ id, antesDe }, usuarioAtivo);
    }

    @Post(":id/restaurar")
    restaurar(
        @Param("id", ParseIntPipe) id: number,
        @Body() dto: FichaAgenteRestaurarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        return this.fichaAgenteService.restaurarFicha({ ...dto, id }, usuarioAtivo);
    }
}
