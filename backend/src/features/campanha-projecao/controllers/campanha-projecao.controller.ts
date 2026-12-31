import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query } from "@nestjs/common";
import type {
    CampanhaEncontroEspectadorRecuperarDto,
    CampanhaPainelEspectadorDto,
    CampanhaPainelEspectadorRecuperarDto,
    CampanhaPreviaJogadorDto,
    CampanhaPreviaJogadorFichaRecuperarDto,
    CampanhaPreviaJogadorRecuperarDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type {
    CenaDocumentoResumoDto,
    CenaEspectadorAtivaRecuperarDto,
    CenaEspectadorDocumentoRecuperarDto,
    CenaEspectadorDocumentosListarDto,
    CenaRecuperadaDto,
} from "@contratados-rpg/shared/dtos/cena";
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import type { FichaRecuperadaDto } from "@contratados-rpg/shared/dtos/ficha";
import { ActiveUser } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CampanhaProjecaoService } from "../services/campanha-projecao.service";

/**
 * Endpoints das projeções de leitura de `m8-espectadores-campanha` (m8-02) — rotas
 * **protegidas**. Controller burra: só monta o DTO com `id`/`usuarioAlvoId` do `@Param` e
 * `pagina`/`itensPorPagina` da `@Query` (microinteligência sancionada — §7.1), repassa à service.
 * Permissões e cálculo do recorte vivem em `CampanhaProjecaoService`.
 */
@Controller()
@DocumentarController("Campanhas")
export class CampanhaProjecaoController {
    constructor(private readonly campanhaProjecaoService: CampanhaProjecaoService) {}

    @Get("campanha/:id/painel-espectador")
    async recuperarPainelEspectador(
        @Param("id", ParseIntPipe) id: number,
        @Query("pagina", new DefaultValuePipe(1), ParseIntPipe) pagina: number,
        @Query("itensPorPagina", new DefaultValuePipe(20), ParseIntPipe) itensPorPagina: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaPainelEspectadorDto> {
        const campanhaPainelEspectadorRecuperarDto: CampanhaPainelEspectadorRecuperarDto = {
            campanhaId: id,
            pagina: pagina,
            itensPorPagina: itensPorPagina,
        };

        const painel = await this.campanhaProjecaoService.recuperarPainelEspectador(
            campanhaPainelEspectadorRecuperarDto,
            usuarioAtivo,
        );

        return painel;
    }

    /** Cena ativa independente de existir iniciativa. */
    @Get("campanha/:id/painel-espectador/cena-ativa")
    async recuperarCenaAtivaPainelEspectador(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaRecuperadaDto | null> {
        const cenaEspectadorAtivaRecuperarDto: CenaEspectadorAtivaRecuperarDto = {
            campanhaId: id,
        };

        const cena = await this.campanhaProjecaoService.recuperarCenaAtivaPainelEspectador(
            cenaEspectadorAtivaRecuperarDto,
            usuarioAtivo,
        );

        return cena;
    }

    /** Vínculos revelados da Investigação atual. */
    @Get("campanha/:id/painel-espectador/cena/:cenaId/documento")
    async listarDocumentosCenaPainelEspectador(
        @Param("id", ParseIntPipe) id: number,
        @Param("cenaId", ParseIntPipe) cenaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaEspectadorDocumentosListarDto: CenaEspectadorDocumentosListarDto = {
            campanhaId: id,
            cenaId: cenaId,
        };

        const documentos = await this.campanhaProjecaoService.listarDocumentosCenaPainelEspectador(
            cenaEspectadorDocumentosListarDto,
            usuarioAtivo,
        );

        return documentos;
    }

    /** Documento revelado ainda vinculado à Investigação atual. */
    @Get("campanha/:id/painel-espectador/cena/:cenaId/documento/:documentoId")
    async recuperarDocumentoCenaPainelEspectador(
        @Param("id", ParseIntPipe) id: number,
        @Param("cenaId", ParseIntPipe) cenaId: number,
        @Param("documentoId", ParseIntPipe) documentoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoRecuperadoDto> {
        const cenaEspectadorDocumentoRecuperarDto: CenaEspectadorDocumentoRecuperarDto = {
            campanhaId: id,
            cenaId: cenaId,
            documentoId: documentoId,
        };

        const documento = await this.campanhaProjecaoService.recuperarDocumentoCenaPainelEspectador(
            cenaEspectadorDocumentoRecuperarDto,
            usuarioAtivo,
        );

        return documento;
    }

    @Get("campanha/:id/painel-espectador/encontro-ativo")
    async recuperarEncontroAtivoPainelEspectador(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto | null> {
        const campanhaEncontroEspectadorRecuperarDto: CampanhaEncontroEspectadorRecuperarDto = {
            campanhaId: id,
        };

        const encontro = await this.campanhaProjecaoService.recuperarEncontroAtivoPainelEspectador(
            campanhaEncontroEspectadorRecuperarDto,
            usuarioAtivo,
        );

        return encontro;
    }

    @Get("campanha/:id/previa-jogador/:usuarioAlvoId")
    async recuperarPreviaJogador(
        @Param("id", ParseIntPipe) id: number,
        @Param("usuarioAlvoId", ParseIntPipe) usuarioAlvoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaPreviaJogadorDto> {
        const campanhaPreviaJogadorRecuperarDto: CampanhaPreviaJogadorRecuperarDto = {
            campanhaId: id,
            usuarioAlvoId: usuarioAlvoId,
        };

        const previa = await this.campanhaProjecaoService.recuperarPreviaJogador(
            campanhaPreviaJogadorRecuperarDto,
            usuarioAtivo,
        );

        return previa;
    }

    @Get("campanha/:id/previa-jogador/:usuarioAlvoId/encontro-ativo")
    async recuperarEncontroAtivoPreviaJogador(
        @Param("id", ParseIntPipe) id: number,
        @Param("usuarioAlvoId", ParseIntPipe) usuarioAlvoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto | null> {
        const campanhaPreviaJogadorRecuperarDto: CampanhaPreviaJogadorRecuperarDto = {
            campanhaId: id,
            usuarioAlvoId: usuarioAlvoId,
        };

        const encontro = await this.campanhaProjecaoService.recuperarEncontroAtivoPreviaJogador(
            campanhaPreviaJogadorRecuperarDto,
            usuarioAtivo,
        );

        return encontro;
    }

    @Get("campanha/:id/previa-jogador/:usuarioAlvoId/ficha/:fichaId")
    async recuperarFichaPreviaJogador(
        @Param("id", ParseIntPipe) id: number,
        @Param("usuarioAlvoId", ParseIntPipe) usuarioAlvoId: number,
        @Param("fichaId", ParseIntPipe) fichaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        const campanhaPreviaJogadorFichaRecuperarDto: CampanhaPreviaJogadorFichaRecuperarDto = {
            campanhaId: id,
            usuarioAlvoId: usuarioAlvoId,
            fichaId: fichaId,
        };

        const ficha = await this.campanhaProjecaoService.recuperarFichaPreviaJogador(
            campanhaPreviaJogadorFichaRecuperarDto,
            usuarioAtivo,
        );

        return ficha;
    }
}
