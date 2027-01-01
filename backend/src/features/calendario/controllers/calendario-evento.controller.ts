import { Controller, Delete, Param, ParseIntPipe, Post, Put } from "@nestjs/common";
import type {
    CalendarioEventoAlteradoDto,
    CalendarioEventoAlterarDto,
    CalendarioEventoCriadoDto,
    CalendarioEventoCriarDto,
    CalendarioEventoExcluirDto,
    CalendarioEventoOcultoAlteradoDto,
    CalendarioEventoOcultoAlterarDto,
} from "@contratados-rpg/shared/dtos/calendario";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CalendarioEventoService } from "../services/calendario-evento.service";

/** Os acontecimentos do calendário. Rotas protegidas. */
@Controller()
@DocumentarController("Calendário")
export class CalendarioEventoController {
    constructor(private readonly calendarioEventoService: CalendarioEventoService) {}

    @Post("campanha/:campanhaId/calendario/evento")
    async criar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: CalendarioEventoCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CalendarioEventoCriadoDto> {
        const calendarioEventoCriarDto: CalendarioEventoCriarDto = {
            campanhaId: campanhaId,
            titulo: dto.titulo,
            descricao: dto.descricao,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            cor: dto.cor,
            oculto: dto.oculto,
        };

        const eventoCriado = await this.calendarioEventoService.criar(calendarioEventoCriarDto, usuarioAtivo);

        return eventoCriado;
    }

    @Put("calendario/evento/:id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CalendarioEventoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CalendarioEventoAlteradoDto> {
        const calendarioEventoAlterarDto: CalendarioEventoAlterarDto = {
            id: id,
            titulo: dto.titulo,
            descricao: dto.descricao,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            cor: dto.cor,
        };

        const eventoAlterado = await this.calendarioEventoService.alterar(calendarioEventoAlterarDto, usuarioAtivo);

        return eventoAlterado;
    }

    @Put("calendario/evento/:id/oculto")
    async alterarOculto(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CalendarioEventoOcultoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CalendarioEventoOcultoAlteradoDto> {
        const calendarioEventoOcultoAlterarDto: CalendarioEventoOcultoAlterarDto = {
            id: id,
            oculto: dto.oculto,
        };

        const eventoAlterado = await this.calendarioEventoService.alterarOculto(
            calendarioEventoOcultoAlterarDto, usuarioAtivo,
        );

        return eventoAlterado;
    }

    @Delete("calendario/evento/:id")
    async excluir(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const calendarioEventoExcluirDto: CalendarioEventoExcluirDto = {
            id: id,
        };

        await this.calendarioEventoService.excluir(calendarioEventoExcluirDto, usuarioAtivo);
    }
}
