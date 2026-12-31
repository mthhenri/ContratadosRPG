import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import type {
  QuadroCategoriaAlteradaDto,
  QuadroCategoriaAlterarDto,
  QuadroCategoriaCriadaDto,
  QuadroCategoriaCriarDto,
  QuadroDocumentoReveladoDto,
  QuadroDto,
  QuadroFioAlteradoDto,
  QuadroFioAlterarDto,
  QuadroFioCriadoDto,
  QuadroFioCriarDto,
  QuadroLugarCategoriaAlteradaDto,
  QuadroLugarCategoriaAlterarDto,
  QuadroLugarCriadoDto,
  QuadroLugarCriarDto,
  QuadroLugarMestreCriadoDto,
  QuadroLugarMestreCriarDto,
  QuadroLugarPosicaoAlteradaDto,
  QuadroLugarPosicaoAlterarDto,
  QuadroLugarQuandoAlteradoDto,
  QuadroLugarQuandoAlterarDto,
  QuadroNotaAlteradaDto,
  QuadroNotaAlterarDto,
  QuadroNotaCriadaDto,
  QuadroNotaCriarDto,
  QuadroPaginaCriadaDto,
  QuadroPaginaCriarDto,
  QuadroZonaAlteradaDto,
  QuadroZonaAlterarDto,
  QuadroZonaCriadaDto,
  QuadroZonaCriarDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { ActiveUser } from '../../../core/decorators';
import { DocumentarController } from '../../../core/openapi';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { QuadroService } from '../services/quadro.service';

/**
 * Endpoints do quadro de investigação — rotas **protegidas**. Nenhuma recebe o cargo do quadro: a
 * service o decide pelo papel do usuário. Controller burra: só mescla o id da rota no DTO.
 */
@Controller()
@DocumentarController('Quadro')
export class QuadroController {
  constructor(private readonly quadroService: QuadroService) {}

  @Get('campanha/:campanhaId/quadro')
  recuperar(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroDto> {
    return this.quadroService.recuperarQuadro({ campanhaId }, usuarioAtivo);
  }

  @Get('campanha/:campanhaId/quadro-jogadores')
  recuperarJogadores(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroDto> {
    return this.quadroService.recuperarQuadroJogadores({ campanhaId }, usuarioAtivo);
  }

  @Get('campanha/:campanhaId/quadro-jogadores/previa/:usuarioAlvoId')
  recuperarJogadoresPrevia(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Param('usuarioAlvoId', ParseIntPipe) usuarioAlvoId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroDto> {
    return this.quadroService.recuperarQuadroJogadoresPrevia(
      { campanhaId, usuarioAlvoId },
      usuarioAtivo,
    );
  }

  @Post('campanha/:campanhaId/quadro-pagina')
  criarPagina(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: QuadroPaginaCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroPaginaCriadaDto> {
    return this.quadroService.criarPagina({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/quadro-nota')
  criarNota(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: QuadroNotaCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroNotaCriadaDto> {
    return this.quadroService.criarNota({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Put('quadro-nota/:id')
  alterarNota(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroNotaAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroNotaAlteradaDto> {
    return this.quadroService.alterarNota({ ...dto, id }, usuarioAtivo);
  }

  @Delete('quadro-nota/:id')
  excluirNota(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.quadroService.excluirNota({ id }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/quadro-lugar')
  criarLugar(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: QuadroLugarCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarCriadoDto> {
    return this.quadroService.criarLugar({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Post('quadro-documento/:documentoId/revelar')
  revelarDocumento(
    @Param('documentoId', ParseIntPipe) documentoId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroDocumentoReveladoDto> {
    return this.quadroService.revelarDocumentoNoQuadro({ documentoId }, usuarioAtivo);
  }

  @Post('quadro-lugar/:id/mestre')
  criarLugarMestre(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroLugarMestreCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarMestreCriadoDto> {
    return this.quadroService.criarLugarMestre({ ...dto, id }, usuarioAtivo);
  }

  @Put('quadro-lugar/:id/posicao')
  alterarPosicaoLugar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroLugarPosicaoAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarPosicaoAlteradaDto> {
    return this.quadroService.alterarPosicaoLugar({ ...dto, id }, usuarioAtivo);
  }

  @Put('quadro-lugar/:id/quando')
  alterarQuandoLugar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroLugarQuandoAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarQuandoAlteradoDto> {
    return this.quadroService.alterarQuandoLugar({ ...dto, id }, usuarioAtivo);
  }

  @Put('quadro-lugar/:id/categoria')
  alterarCategoriaLugar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroLugarCategoriaAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarCategoriaAlteradaDto> {
    return this.quadroService.alterarCategoriaLugar({ ...dto, id }, usuarioAtivo);
  }

  @Delete('quadro-lugar/:id')
  removerLugar(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.quadroService.removerLugar({ id }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/quadro-fio')
  criarFio(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: QuadroFioCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroFioCriadoDto> {
    return this.quadroService.criarFio({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Put('quadro-fio/:id')
  alterarFio(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroFioAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroFioAlteradoDto> {
    return this.quadroService.alterarFio({ ...dto, id }, usuarioAtivo);
  }

  @Delete('quadro-fio/:id')
  excluirFio(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.quadroService.excluirFio({ id }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/quadro-zona')
  criarZona(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: QuadroZonaCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroZonaCriadaDto> {
    return this.quadroService.criarZona({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Put('quadro-zona/:id')
  alterarZona(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroZonaAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroZonaAlteradaDto> {
    return this.quadroService.alterarZona({ ...dto, id }, usuarioAtivo);
  }

  @Delete('quadro-zona/:id')
  excluirZona(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.quadroService.excluirZona({ id }, usuarioAtivo);
  }

  @Post('campanha/:campanhaId/quadro-categoria')
  criarCategoria(
    @Param('campanhaId', ParseIntPipe) campanhaId: number,
    @Body() dto: QuadroCategoriaCriarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroCategoriaCriadaDto> {
    return this.quadroService.criarCategoria({ ...dto, campanhaId }, usuarioAtivo);
  }

  @Put('quadro-categoria/:id')
  alterarCategoria(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: QuadroCategoriaAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<QuadroCategoriaAlteradaDto> {
    return this.quadroService.alterarCategoria({ ...dto, id }, usuarioAtivo);
  }

  @Delete('quadro-categoria/:id')
  excluirCategoria(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<void> {
    return this.quadroService.excluirCategoria({ id }, usuarioAtivo);
  }
}
