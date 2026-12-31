import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import type {
  CalendarioAnexoCriadoDto,
  CalendarioAnexoCriarDto,
  CalendarioEventoAlteradoDto,
  CalendarioEventoAlterarDto,
  CalendarioEventoCriadoDto,
  CalendarioEventoCriarDto,
  CalendarioEventoOcultoAlteradoDto,
  CalendarioEventoOcultoAlterarDto,
  CalendarioHojeAlteradoDto,
  CalendarioHojeAlterarDto,
  CalendarioRecuperadoDto,
} from '@contratados-rpg/shared/dtos/calendario';
import { ActiveUser } from '../../../core/decorators';
import { DocumentarController } from '../../../core/openapi';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { CalendarioService } from '../services/calendario.service';

/**
 * Endpoints do calendário do mundo — rotas **protegidas**. Controller burra: só mescla ids e
 * parâmetros de rota no DTO; permissão e visibilidade são da `CalendarioService`.
 */
@Controller()
@DocumentarController('Calendário')
export class CalendarioController {
  constructor(private readonly calendarioService: CalendarioService) {}

  @Get('campanha/:campanhaId/calendario')
  recuperar(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Query('inicio') inicioData: string,
    @Query('fim') fimData: string,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CalendarioRecuperadoDto> {
    return this.calendarioService.recuperarCalendario({ campanhaId, inicioData, fimData }, usuarioAtivo);
  }

  @Put('campanha/:campanhaId/calendario/hoje')
  alterarHoje(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: Omit<CalendarioHojeAlterarDto, 'campanhaId'>,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CalendarioHojeAlteradoDto> {
    return this.calendarioService.alterarHoje({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/calendario/evento')
  criarEvento(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: Omit<CalendarioEventoCriarDto, 'campanhaId'>,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CalendarioEventoCriadoDto> {
    return this.calendarioService.criarEvento({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Put('calendario/evento/:id')
  alterarEvento(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Omit<CalendarioEventoAlterarDto, 'id'>,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CalendarioEventoAlteradoDto> {
    return this.calendarioService.alterarEvento({ ...dto, id }, usuarioAtivo);
  }

  @Put('calendario/evento/:id/oculto')
  alterarOcultoEvento(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Omit<CalendarioEventoOcultoAlterarDto, 'id'>,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CalendarioEventoOcultoAlteradoDto> {
    return this.calendarioService.alterarOcultoEvento({ ...dto, id }, usuarioAtivo);
  }

  @Delete('calendario/evento/:id')
  excluirEvento(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.calendarioService.excluirEvento({ id }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/calendario/anexo')
  criarAnexo(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: Omit<CalendarioAnexoCriarDto, 'campanhaId'>,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CalendarioAnexoCriadoDto> {
    return this.calendarioService.criarAnexo({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Delete('calendario/anexo/:id')
  excluirAnexo(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.calendarioService.excluirAnexo({ id }, usuarioAtivo);
  }
}
