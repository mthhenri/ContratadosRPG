import {
    Body, Controller, Get, Param, ParseIntPipe, Post, Query,
} from "@nestjs/common";
import type { FichaLeituraDto, FichaResumoDto } from "@contratados-rpg/shared/dtos/ficha";
import type {
    FichaAgenteAlterarDto,
    FichaAgenteCopiaCriarDto,
    FichaAgenteCriarDto,
    FichaAgenteOriginalResumoDto,
    FichaAgenteRecuperadaDto,
    FichaAgenteRestaurarDto,
    FichaAgenteRevisaoDto,
    FichaAgenteRevisoesDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { ActiveUser } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaAgenteService } from "../services/ficha-agente.service";
import { FichaCopiaService } from "../services/ficha-copia.service";

/** Rotas da ficha de agente 5.0.0 (m13-05). Permissão, conferência e gravação são da service. */
@Controller("ficha/agente")
@DocumentarController("Fichas")
export class FichaAgenteController {
    constructor(
        private readonly fichaAgenteService: FichaAgenteService,
        private readonly fichaCopiaService: FichaCopiaService,
    ) {}

    @Post()
    criar(
        @Body() dto: FichaAgenteCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        return this.fichaAgenteService.criarFicha(dto, usuarioAtivo);
    }

    /** Traz uma ficha da 4.1.4 (m14-02). */
    @Post("copias")
    trazer(
        @Body() dto: FichaAgenteCopiaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        return this.fichaCopiaService.trazerFicha(dto, usuarioAtivo);
    }

    /** As fichas da 4.1.4 que dá para trazer. */
    @Get("originais")
    listarOriginais(
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<readonly FichaAgenteOriginalResumoDto[]> {
        return this.fichaCopiaService.listarOriginais(usuarioAtivo);
    }

    /** As cópias que quem pediu edita por ser o Mestre. */
    @Get("copias")
    listarCopias(@ActiveUser() usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        return this.fichaCopiaService.listarCopiasParaMestre(usuarioAtivo);
    }

    @Get(":id")
    recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        return this.fichaAgenteService.recuperarFicha({ id }, usuarioAtivo);
    }

    /** A ficha da 4.1.4 de onde a cópia veio, só para ler (m14-03). */
    @Get(":id/original")
    lerOriginal(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaLeituraDto> {
        return this.fichaCopiaService.lerOriginal({ id }, usuarioAtivo);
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
