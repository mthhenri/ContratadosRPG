import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type {
  EncontroCombatenteAdicionarDto,
  EncontroCombatenteCondicaoAtribuirDto,
  EncontroCombatenteCondicaoRemoverDto,
  EncontroCombatenteDadosAlterarDto,
  EncontroCombatenteEnergiaAjustarDto,
  EncontroCombatenteIniciativaAtribuirDto,
  EncontroCombatenteIniciativaFormulaAlterarDto,
  EncontroCombatenteIdentidadeAlterarDto,
  EncontroCombatenteVidaAjustarDto,
  EncontroEmpateOrdenarDto,
  EncontroIniciativaRolarDto,
  EncontroRecuperadoDto,
  EncontroResumoDto,
  EncontroTurnoAvancarDto,
} from '@contratados-rpg/shared/dtos/encontro';
import { montarArquivoImagem } from '../../../core/storage';
import { ActiveUser } from '../../../core/decorators';
import { DocumentarController } from '../../../core/openapi';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { EncontroService } from '../services/encontro.service';

/**
 * Endpoints do Encontro de Combate (m7-03) — rotas **protegidas**, sem prefixo comum:
 * `campanha/:id/encontro` para listar e `encontro/:id/...` para o encontro em si. Criar
 * (`POST campanha/:id/encontro`) e encerrar (`POST encontro/:id/encerrar`) mantêm a URL, mas vivem
 * no `CenaController` desde a m7-22 — o ciclo de vida do encontro é o da cena-mãe.
 * Controller burra: só monta o DTO com o `id` do `@Param` (microinteligência sancionada — §7.1) e
 * repassa à service. Permissões vivem na service.
 */
@Controller()
@DocumentarController('Encontros')
export class EncontroController {
  constructor(private readonly encontroService: EncontroService) {}

  @Get('campanha/:id/encontro')
  listarPorCampanha(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroResumoDto[]> {
    return this.encontroService.listarPorCampanha({ campanhaId: id }, usuarioAtivo);
  }

  @Get('encontro/:id')
  recuperar(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.recuperarEncontro({ id }, usuarioAtivo);
  }

  @Post('encontro/:id/combatente')
  adicionarCombatente(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteAdicionarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.adicionarCombatente({ ...dto, encontroId: id }, usuarioAtivo);
  }

  @Delete('encontro/combatente/:id')
  removerCombatente(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.removerCombatente({ id }, usuarioAtivo);
  }

  @Put('encontro/combatente/:id/identidade')
  alterarIdentidadeAvulso(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteIdentidadeAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.alterarIdentidadeAvulso({ ...dto, id }, usuarioAtivo);
  }

  @Put('encontro/combatente/:id/dados')
  alterarDadosAvulso(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteDadosAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.alterarDadosAvulso({ ...dto, id }, usuarioAtivo);
  }

  @Put('encontro/:id/empate')
  ordenarEmpate(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroEmpateOrdenarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.ordenarEmpate({ ...dto, encontroId: id }, usuarioAtivo);
  }

  @Post('encontro/combatente/:id/imagem')
  @UseInterceptors(FileInterceptor('arquivo'))
  alterarImagemAvulso(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() arquivo: Express.Multer.File | undefined,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.alterarImagemAvulso({ id, arquivo: montarArquivoImagem(arquivo) }, usuarioAtivo);
  }

  @Delete('encontro/combatente/:id/imagem')
  excluirImagemAvulso(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.excluirImagemAvulso({ id }, usuarioAtivo);
  }

  @Put('encontro/combatente/:id/iniciativa')
  atribuirIniciativa(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteIniciativaAtribuirDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.atribuirIniciativa({ ...dto, id }, usuarioAtivo);
  }

  @Put('encontro/combatente/:id/iniciativa/formula')
  alterarFormulaIniciativa(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteIniciativaFormulaAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.alterarFormulaIniciativa({ ...dto, id }, usuarioAtivo);
  }

  @Post('encontro/:id/iniciar')
  iniciar(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.iniciarEncontro({ id }, usuarioAtivo);
  }

  @Post('encontro/:id/turno/avancar')
  avancarTurno(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroTurnoAvancarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.avancarTurno({ ...dto, id }, usuarioAtivo);
  }

  @Post('encontro/:id/turno/voltar')
  voltarTurno(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.voltarTurno({ id }, usuarioAtivo);
  }

  @Post('encontro/:id/iniciativa/pedido')
  pedirIniciativa(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.pedirIniciativa({ id }, usuarioAtivo);
  }

  @Put('encontro/combatente/:id/vida')
  ajustarVida(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteVidaAjustarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.ajustarVida({ ...dto, id }, usuarioAtivo);
  }

  @Put('encontro/combatente/:id/energia')
  ajustarEnergia(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteEnergiaAjustarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.ajustarEnergia({ ...dto, id }, usuarioAtivo);
  }

  @Post('encontro/combatente/:id/condicao')
  aplicarCondicao(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteCondicaoAtribuirDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.aplicarCondicao({ ...dto, id }, usuarioAtivo);
  }

  @Delete('encontro/combatente/:id/condicao')
  removerCondicao(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroCombatenteCondicaoRemoverDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.removerCondicao({ ...dto, id }, usuarioAtivo);
  }

  @Put('encontro/:id/iniciativa')
  rolarIniciativasFaltantes(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncontroIniciativaRolarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto> {
    return this.encontroService.rolarIniciativasFaltantes({ ...dto, encontroId: id }, usuarioAtivo);
  }
}
