import { Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from "@nestjs/common";
import type {
    CenaAbrirDto,
    CenaCampanhaCriarDto,
    CenaCriadaDto,
    CenaCriarDto,
    CenaDocumentoAnexarDto,
    CenaDocumentoFocoLimparDto,
    CenaDocumentoListarDto,
    CenaDocumentoReordenarDto,
    CenaDocumentoResumoDto,
    CenaDocumentoVinculoAnexarDto,
    CenaDocumentoVinculoApresentarDto,
    CenaDocumentoVinculoFocarDto,
    CenaDocumentoVinculoRemoverDto,
    CenaDocumentoVinculoReordenarDto,
    CenaEncerrarDto,
    CenaListarDto,
    CenaRecuperadaDto,
    CenaRecuperarDto,
    CenaReordenarDto,
    CenaResumoDto,
    CenaTipoAlterarDto,
} from "@contratados-rpg/shared/dtos/cena";
import type {
    EncontroCampanhaCriarDto,
    EncontroCriadoDto,
    EncontroCriarDto,
    EncontroEncerrarDto,
    EncontroRecuperadoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CenaDocumentoService } from "../services/cena-documento.service";
import { CenaService } from "../services/cena.service";

/**
 * Rotas de Cena, protegidas e sem prefixo comum: `campanha/:id/cena` para criar, listar e reordenar e
 * `cena/:id/...` para a cena em si.
 *
 * Também responde por duas URLs do encontro cujo ciclo de vida passou a ser o da cena-mãe:
 * `POST campanha/:id/encontro` (cria uma cena `COMBATE` já ativa) e `POST encontro/:id/encerrar`
 * (encerra a cena, e com ela o encontro). A URL não muda para o cliente.
 */
@Controller()
@DocumentarController("Cenas")
export class CenaController {
    constructor(
        private readonly cenaService: CenaService,
        private readonly cenaDocumentoService: CenaDocumentoService,
    ) {}

    @Post("campanha/:id/cena")
    async criar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CenaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaCriadaDto> {
        const cenaCampanhaCriarDto: CenaCampanhaCriarDto = {
            campanhaId: id,
            nome: dto.nome,
            tipo: dto.tipo,
            ativarImediatamente: dto.ativarImediatamente,
        };

        const cena = await this.cenaService.criarCena(cenaCampanhaCriarDto, usuarioAtivo);

        return cena;
    }

    @Get("campanha/:id/cena")
    async listarPorCampanha(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaResumoDto[]> {
        const cenaListarDto: CenaListarDto = {
            campanhaId: id,
        };

        const cenas = await this.cenaService.listarPorCampanha(cenaListarDto, usuarioAtivo);

        return cenas;
    }

    @Put("campanha/:id/cena/ordem")
    async reordenar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CenaReordenarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaResumoDto[]> {
        const cenaReordenarDto: CenaReordenarDto = {
            campanhaId: id,
            ordem: dto.ordem,
        };

        const cenas = await this.cenaService.reordenarCenas(cenaReordenarDto, usuarioAtivo);

        return cenas;
    }

    @Get("cena/:id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaRecuperadaDto> {
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: id,
        };

        const cena = await this.cenaService.recuperarCena(cenaRecuperarDto, usuarioAtivo);

        return cena;
    }

    @Post("cena/:id/abrir")
    async abrir(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaRecuperadaDto> {
        const cenaAbrirDto: CenaAbrirDto = {
            id: id,
        };

        const cena = await this.cenaService.abrirCena(cenaAbrirDto, usuarioAtivo);

        return cena;
    }

    @Post("cena/:id/encerrar")
    async encerrar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaRecuperadaDto> {
        const cenaEncerrarDto: CenaEncerrarDto = {
            id: id,
        };

        const cena = await this.cenaService.encerrarCena(cenaEncerrarDto, usuarioAtivo);

        return cena;
    }

    @Post("cena/:id/tipo")
    async alterarTipo(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CenaTipoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaRecuperadaDto> {
        const cenaTipoAlterarDto: CenaTipoAlterarDto = {
            id: id,
            tipo: dto.tipo,
        };

        const cena = await this.cenaService.alterarTipo(cenaTipoAlterarDto, usuarioAtivo);

        return cena;
    }

    @Post("campanha/:id/encontro")
    async criarEncontro(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroCriadoDto> {
        const encontroCampanhaCriarDto: EncontroCampanhaCriarDto = {
            campanhaId: id,
            nome: dto.nome,
        };

        const encontro = await this.cenaService.criarEncontro(encontroCampanhaCriarDto, usuarioAtivo);

        return encontro;
    }

    @Post("encontro/:id/encerrar")
    async encerrarEncontro(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroEncerrarDto: EncontroEncerrarDto = {
            id: id,
        };

        const encontro = await this.cenaService.encerrarCenaDoEncontro(encontroEncerrarDto, usuarioAtivo);

        return encontro;
    }

    // ── Coluna Documentos ─────────────────────────────────────────────────────

    @Get("cena/:id/documento")
    async listarDocumentos(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoListarDto: CenaDocumentoListarDto = {
            cenaId: id,
        };

        const documentos = await this.cenaDocumentoService.listar(cenaDocumentoListarDto, usuarioAtivo);

        return documentos;
    }

    @Post("cena/:id/documento")
    async anexarDocumento(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CenaDocumentoAnexarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoVinculoAnexarDto: CenaDocumentoVinculoAnexarDto = {
            cenaId: id,
            documentoId: dto.documentoId,
        };

        const documentos = await this.cenaDocumentoService.anexar(cenaDocumentoVinculoAnexarDto, usuarioAtivo);

        return documentos;
    }

    @Put("cena/:id/documento/ordem")
    async reordenarDocumentos(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CenaDocumentoReordenarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoVinculoReordenarDto: CenaDocumentoVinculoReordenarDto = {
            cenaId: id,
            ordem: dto.ordem,
        };

        const documentos = await this.cenaDocumentoService.reordenar(cenaDocumentoVinculoReordenarDto, usuarioAtivo);

        return documentos;
    }

    @Delete("cena/:id/documento/foco")
    async limparFocoDocumento(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoFocoLimparDto: CenaDocumentoFocoLimparDto = {
            cenaId: id,
        };

        const documentos = await this.cenaDocumentoService.limparFoco(cenaDocumentoFocoLimparDto, usuarioAtivo);

        return documentos;
    }

    @Delete("cena/:id/documento/:documentoId")
    async removerDocumento(
        @Param("id", ParseIntPipe) id: number,
        @Param("documentoId", ParseIntPipe) documentoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoVinculoRemoverDto: CenaDocumentoVinculoRemoverDto = {
            cenaId: id,
            documentoId: documentoId,
        };

        const documentos = await this.cenaDocumentoService.remover(cenaDocumentoVinculoRemoverDto, usuarioAtivo);

        return documentos;
    }

    @Post("cena/:id/documento/:documentoId/focar")
    async focarDocumento(
        @Param("id", ParseIntPipe) id: number,
        @Param("documentoId", ParseIntPipe) documentoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoVinculoFocarDto: CenaDocumentoVinculoFocarDto = {
            cenaId: id,
            documentoId: documentoId,
        };

        const documentos = await this.cenaDocumentoService.focar(cenaDocumentoVinculoFocarDto, usuarioAtivo);

        return documentos;
    }

    @Post("cena/:id/documento/:documentoId/apresentar")
    async apresentarDocumento(
        @Param("id", ParseIntPipe) id: number,
        @Param("documentoId", ParseIntPipe) documentoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoVinculoApresentarDto: CenaDocumentoVinculoApresentarDto = {
            cenaId: id,
            documentoId: documentoId,
        };

        const documentos = await this.cenaDocumentoService.apresentar(cenaDocumentoVinculoApresentarDto, usuarioAtivo);

        return documentos;
    }
}
