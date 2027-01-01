import { Controller, DefaultValuePipe, Delete, Get, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import type {
    RolagemAvulsoRegistrarDto,
    RolagemCampanhaAvulsaRegistrarDto,
    RolagemFeedListarDto,
    RolagemExcluidaDto,
    RolagemExcluirDto,
    RolagemFichaRegistrarDto,
    RolagemHistoricoListarDto,
    RolagemRegistrarDto,
    RolagemResumoDto,
} from "@contratados-rpg/shared/dtos/rolagem";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { ROLAGEM_FEED_LIMITE_PADRAO } from "@contratados-rpg/shared/validators";
import { ActiveUser, BodyOrEmpty, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { RolagemService } from "../services/rolagem.service";

/**
 * Endpoints de rolagem (m3-27) — rotas **protegidas**, sem prefixo comum: `POST`/`GET
 * /ficha/:id/rolagem` (registro + histórico da ficha) e `GET /campanha/:id/rolagem` (feed da
 * campanha). Controller burra: só monta o DTO com o `id`/`campanhaId` do `@Param`/`@Query`
 * (microinteligência sancionada — §7.1) e repassa à service. Permissões vivem na service.
 */
@Controller()
@DocumentarController("Rolagens")
export class RolagemController {
    constructor(private readonly rolagemService: RolagemService) {}

    @Post("ficha/:id/rolagem")
    async registrar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: RolagemRegistrarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto> {
        const rolagemFichaRegistrarDto: RolagemFichaRegistrarDto = {
            fichaId: id,
            rotulo: dto.rotulo,
            formula: dto.formula,
            visibilidade: dto.visibilidade,
            resultado: dto.resultado,
        };

        const rolagem = await this.rolagemService.registrarRolagem(rolagemFichaRegistrarDto, usuarioAtivo);

        return rolagem;
    }

    @Post("encontro/:encontroId/combatente/:combatenteId/rolagem")
    async registrarAvulso(
        @Param("encontroId", ParseIntPipe) encontroId: number,
        @Param("combatenteId", ParseIntPipe) combatenteId: number,
        @BodyOrEmpty() dto: RolagemRegistrarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto> {
        const rolagemAvulsoRegistrarDto: RolagemAvulsoRegistrarDto = {
            encontroId: encontroId,
            combatenteId: combatenteId,
            rotulo: dto.rotulo,
            formula: dto.formula,
            visibilidade: dto.visibilidade,
            resultado: dto.resultado,
        };

        const rolagem = await this.rolagemService.registrarRolagemAvulso(rolagemAvulsoRegistrarDto, usuarioAtivo);

        return rolagem;
    }

    @Post("campanha/:id/rolagem-avulsa")
    async registrarCampanhaAvulsa(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: RolagemRegistrarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto> {
        const rolagemCampanhaAvulsaRegistrarDto: RolagemCampanhaAvulsaRegistrarDto = {
            campanhaId: id,
            rotulo: dto.rotulo,
            formula: dto.formula,
            visibilidade: dto.visibilidade,
            resultado: dto.resultado,
        };

        const rolagem = await this.rolagemService.registrarCampanhaAvulsa(
            rolagemCampanhaAvulsaRegistrarDto,
            usuarioAtivo,
        );

        return rolagem;
    }

    @Get("ficha/:id/rolagem")
    async listarHistorico(
        @Param("id", ParseIntPipe) id: number,
        @Query("pagina", new DefaultValuePipe(1), ParseIntPipe) pagina: number,
        @Query("itensPorPagina", new DefaultValuePipe(20), ParseIntPipe) itensPorPagina: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<RolagemResumoDto>> {
        const rolagemHistoricoListarDto: RolagemHistoricoListarDto = {
            fichaId: id,
            pagina: pagina,
            itensPorPagina: itensPorPagina,
        };

        const historico = await this.rolagemService.listarHistorico(rolagemHistoricoListarDto, usuarioAtivo);

        return historico;
    }

    @Get("campanha/:id/rolagem")
    async listarFeed(
        @Param("id", ParseIntPipe) id: number,
        @Query("limite", new DefaultValuePipe(ROLAGEM_FEED_LIMITE_PADRAO), ParseIntPipe) limite: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto[]> {
        const rolagemFeedListarDto: RolagemFeedListarDto = {
            campanhaId: id,
            limite: limite,
        };

        const rolagens = await this.rolagemService.listarFeed(rolagemFeedListarDto, usuarioAtivo);

        return rolagens;
    }

    @Delete("rolagem/:id")
    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    async excluir(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RolagemExcluidaDto> {
        const rolagemExcluirDto: RolagemExcluirDto = {
            id: id,
        };

        const rolagem = await this.rolagemService.excluirRolagem(rolagemExcluirDto, usuarioAtivo);

        return rolagem;
    }
}
