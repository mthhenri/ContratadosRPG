import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import type {
  CampanhaPainelEspectadorDto,
  CampanhaPreviaJogadorDto,
} from '@contratados-rpg/shared/dtos/campanha';
import type { FichaRecuperadaDto } from '@contratados-rpg/shared/dtos/ficha';
import type { EncontroRecuperadoDto } from '@contratados-rpg/shared/dtos/encontro';
import type { CenaRecuperadaDto, CenaDocumentoResumoDto } from "@contratados-rpg/shared/dtos/cena";
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";
import { ActiveUser } from '../../../core/decorators';
import { DocumentarController } from '../../../core/openapi';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { CampanhaProjecaoService } from '../services/campanha-projecao.service';

/**
 * Endpoints das projeções de leitura de `m8-espectadores-campanha` (m8-02) — rotas
 * **protegidas**. Controller burra: só monta o DTO com `id`/`usuarioAlvoId` do `@Param` e
 * `pagina`/`itensPorPagina` da `@Query` (microinteligência sancionada — §7.1), repassa à service.
 * Permissões e cálculo do recorte vivem em `CampanhaProjecaoService`.
 */
@Controller()
@DocumentarController('Campanhas')
export class CampanhaProjecaoController {
  constructor(private readonly campanhaProjecaoService: CampanhaProjecaoService) {}

  @Get('campanha/:id/painel-espectador')
  recuperarPainelEspectador(
    @Param('id', ParseIntPipe) id: number,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('itensPorPagina', new DefaultValuePipe(20), ParseIntPipe) itensPorPagina: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CampanhaPainelEspectadorDto> {
    return this.campanhaProjecaoService.recuperarPainelEspectador(
      { campanhaId: id, pagina, itensPorPagina },
      usuarioAtivo,
    );
  }

  /** Cena ativa independente de existir iniciativa. */
  @Get("campanha/:id/painel-espectador/cena-ativa")
  recuperarCenaAtivaPainelEspectador(
    @Param("id", ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CenaRecuperadaDto | null> {
    return this.campanhaProjecaoService.recuperarCenaAtivaPainelEspectador(
      { campanhaId: id }, usuarioAtivo,
    );
  }

  /** Vínculos revelados da Investigação atual. */
  @Get("campanha/:id/painel-espectador/cena/:cenaId/documento")
  listarDocumentosCenaPainelEspectador(
    @Param("id", ParseIntPipe) id: number,
    @Param("cenaId", ParseIntPipe) cenaId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CenaDocumentoResumoDto[]> {
    return this.campanhaProjecaoService.listarDocumentosCenaPainelEspectador(
      { campanhaId: id, cenaId }, usuarioAtivo,
    );
  }

  /** Documento revelado ainda vinculado à Investigação atual. */
  @Get("campanha/:id/painel-espectador/cena/:cenaId/documento/:documentoId")
  recuperarDocumentoCenaPainelEspectador(
    @Param("id", ParseIntPipe) id: number,
    @Param("cenaId", ParseIntPipe) cenaId: number,
    @Param("documentoId", ParseIntPipe) documentoId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<DocumentoRecuperadoDto> {
    return this.campanhaProjecaoService.recuperarDocumentoCenaPainelEspectador(
      { campanhaId: id, cenaId, documentoId }, usuarioAtivo,
    );
  }

  @Get('campanha/:id/painel-espectador/encontro-ativo')
  recuperarEncontroAtivoPainelEspectador(
    @Param('id', ParseIntPipe) id: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto | null> {
    return this.campanhaProjecaoService.recuperarEncontroAtivoPainelEspectador(
      { campanhaId: id, pagina: 1, itensPorPagina: 1 },
      usuarioAtivo,
    );
  }

  @Get('campanha/:id/previa-jogador/:usuarioAlvoId')
  recuperarPreviaJogador(
    @Param('id', ParseIntPipe) id: number,
    @Param('usuarioAlvoId', ParseIntPipe) usuarioAlvoId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<CampanhaPreviaJogadorDto> {
    return this.campanhaProjecaoService.recuperarPreviaJogador(
      { campanhaId: id, usuarioAlvoId },
      usuarioAtivo,
    );
  }

  @Get('campanha/:id/previa-jogador/:usuarioAlvoId/encontro-ativo')
  recuperarEncontroAtivoPreviaJogador(
    @Param('id', ParseIntPipe) id: number,
    @Param('usuarioAlvoId', ParseIntPipe) usuarioAlvoId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto | null> {
    return this.campanhaProjecaoService.recuperarEncontroAtivoPreviaJogador(
      { campanhaId: id, usuarioAlvoId },
      usuarioAtivo,
    );
  }

  @Get('campanha/:id/previa-jogador/:usuarioAlvoId/ficha/:fichaId')
  recuperarFichaPreviaJogador(
    @Param('id', ParseIntPipe) id: number,
    @Param('usuarioAlvoId', ParseIntPipe) usuarioAlvoId: number,
    @Param('fichaId', ParseIntPipe) fichaId: number,
    @ActiveUser() usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    return this.campanhaProjecaoService.recuperarFichaPreviaJogador(
      { campanhaId: id, usuarioAlvoId, fichaId },
      usuarioAtivo,
    );
  }
}
