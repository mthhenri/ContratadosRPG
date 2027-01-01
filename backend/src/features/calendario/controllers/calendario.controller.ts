import { Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query } from "@nestjs/common";
import type {
    CalendarioAnexoCriadoDto,
    CalendarioAnexoCriarDto,
    CalendarioAnexoExcluirDto,
    CalendarioHojeAlteradoDto,
    CalendarioHojeAlterarDto,
    CalendarioRecuperadoDto,
    CalendarioRecuperarDto,
} from "@contratados-rpg/shared/dtos/calendario";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CalendarioService } from "../services/calendario.service";

/** O calendário do mundo: a leitura, o "hoje" e os anexos. Rotas protegidas. */
@Controller()
@DocumentarController("Calendário")
export class CalendarioController {
    constructor(private readonly calendarioService: CalendarioService) {}

    @Get("campanha/:campanhaId/calendario")
    async recuperar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @Query("inicio") inicioData: string,
        @Query("fim") fimData: string,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CalendarioRecuperadoDto> {
        const calendarioRecuperarDto: CalendarioRecuperarDto = {
            campanhaId: campanhaId,
            inicioData: inicioData,
            fimData: fimData,
        };

        const calendario = await this.calendarioService.recuperarCalendario(calendarioRecuperarDto, usuarioAtivo);

        return calendario;
    }

    @Put("campanha/:campanhaId/calendario/hoje")
    async alterarHoje(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: CalendarioHojeAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CalendarioHojeAlteradoDto> {
        const calendarioHojeAlterarDto: CalendarioHojeAlterarDto = {
            campanhaId: campanhaId,
            hojeData: dto.hojeData,
        };

        const hojeAlterado = await this.calendarioService.alterarHoje(calendarioHojeAlterarDto, usuarioAtivo);

        return hojeAlterado;
    }

    @Post("campanha/:campanhaId/calendario/anexo")
    async criarAnexo(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: CalendarioAnexoCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CalendarioAnexoCriadoDto> {
        const calendarioAnexoCriarDto: CalendarioAnexoCriarDto = {
            campanhaId: campanhaId,
            tipo: dto.tipo,
            eventoId: dto.eventoId,
            anexoData: dto.anexoData,
            documentoId: dto.documentoId,
            paginaCadernoId: dto.paginaCadernoId,
        };

        const anexoCriado = await this.calendarioService.criarAnexo(calendarioAnexoCriarDto, usuarioAtivo);

        return anexoCriado;
    }

    @Delete("calendario/anexo/:id")
    async excluirAnexo(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const calendarioAnexoExcluirDto: CalendarioAnexoExcluirDto = {
            id: id,
        };

        await this.calendarioService.excluirAnexo(calendarioAnexoExcluirDto, usuarioAtivo);
    }
}
