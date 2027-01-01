import {
    Controller,
    DefaultValuePipe,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Put,
    Query,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type {
    DocumentoAlteradoDto,
    DocumentoAlterarDto,
    DocumentoBuscaResultadoDto,
    DocumentoBuscarDto,
    DocumentoCriadoDto,
    DocumentoCriarDto,
    DocumentoImagemAlteradaDto,
    DocumentoImagemAlterarDto,
    DocumentoListarDto,
    DocumentoOcultadoDto,
    DocumentoOcultarDto,
    DocumentoRecuperadoDto,
    DocumentoRecuperarDto,
    DocumentoRemoverDto,
    DocumentoReordenarDto,
    DocumentoResumoDto,
    DocumentoReveladoDto,
    DocumentoRevelarDto,
} from "@contratados-rpg/shared/dtos/documento";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { DOCUMENTO_IMAGEM_TAMANHO_MAXIMO_BYTES } from "@contratados-rpg/shared/validators";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { montarArquivoImagem } from "../../../core/storage";
import { ImagemDocumentoGrandeInterceptor } from "../interceptors/imagem-documento-grande.interceptor";
import { DocumentoService } from "../services/documento.service";

/** O arquivo vai para a memória, com um byte de folga sobre o teto (ver `alterarImagem`). */
const OPCOES_UPLOAD_IMAGEM = {
    limits: {
        fileSize: DOCUMENTO_IMAGEM_TAMANHO_MAXIMO_BYTES + 1,
    },
};

/**
 * Endpoints da biblioteca de documentos (m9-02) — rotas **protegidas**:
 * `campanha/:campanhaId/documento` para criar, listar, buscar e reordenar e `documento/:id/...`
 * para o documento em si. Controller burra: só mescla o id da rota no DTO (e monta o arquivo do
 * upload) e repassa à service. Não há `DELETE documento/:id/imagem`: a imagem é o conteúdo do
 * documento — troca-se por upload.
 */
@Controller()
@DocumentarController("Documentos")
export class DocumentoController {
    constructor(private readonly documentoService: DocumentoService) {}

    @Post("campanha/:campanhaId/documento")
    async criar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: DocumentoCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoCriadoDto> {
        const documentoCriarDto: DocumentoCriarDto = {
            campanhaId: campanhaId,
            titulo: dto.titulo,
            tipo: dto.tipo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const resposta = await this.documentoService.criarDocumento(documentoCriarDto, usuarioAtivo);

        return resposta;
    }

    @Get("campanha/:campanhaId/documento")
    async listar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoResumoDto[]> {
        const documentoListarDto: DocumentoListarDto = {
            campanhaId: campanhaId,
        };

        const resposta = await this.documentoService.listarDocumentos(documentoListarDto, usuarioAtivo);

        return resposta;
    }

    /** Busca textual na biblioteca (m9-03) — recortada pelo papel de quem busca, na service. */
    @Get("campanha/:campanhaId/documento/busca")
    async buscar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @Query("termo") termo: string,
        @Query("pagina", new DefaultValuePipe(1), ParseIntPipe) pagina: number,
        @Query("limite", new DefaultValuePipe(20), ParseIntPipe) limite: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<DocumentoBuscaResultadoDto>> {
        const documentoBuscarDto: DocumentoBuscarDto = {
            campanhaId: campanhaId,
            termo: termo,
            pagina: pagina,
            limite: limite,
        };

        const resposta = await this.documentoService.buscarDocumentos(documentoBuscarDto, usuarioAtivo);

        return resposta;
    }

    @Put("campanha/:campanhaId/documento/ordem")
    async reordenar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: DocumentoReordenarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoResumoDto[]> {
        const documentoReordenarDto: DocumentoReordenarDto = {
            campanhaId: campanhaId,
            ordem: dto.ordem,
        };

        const resposta = await this.documentoService.reordenarDocumentos(documentoReordenarDto, usuarioAtivo);

        return resposta;
    }

    @Get("documento/:id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoRecuperadoDto> {
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: id,
        };

        const resposta = await this.documentoService.recuperarDocumento(documentoRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Put("documento/:id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: DocumentoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoAlteradoDto> {
        const documentoAlterarDto: DocumentoAlterarDto = {
            id: id,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            updatedDate: dto.updatedDate,
        };

        const resposta = await this.documentoService.alterarDocumento(documentoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete("documento/:id")
    async remover(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const documentoRemoverDto: DocumentoRemoverDto = {
            id: id,
        };

        await this.documentoService.removerDocumento(documentoRemoverDto, usuarioAtivo);
    }

    @Post("documento/:id/revelar")
    async revelar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoReveladoDto> {
        const documentoRevelarDto: DocumentoRevelarDto = {
            id: id,
        };

        const resposta = await this.documentoService.revelarDocumento(documentoRevelarDto, usuarioAtivo);

        return resposta;
    }

    @Post("documento/:id/ocultar")
    async ocultar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoOcultadoDto> {
        const documentoOcultarDto: DocumentoOcultarDto = {
            id: id,
        };

        const resposta = await this.documentoService.ocultarDocumento(documentoOcultarDto, usuarioAtivo);

        return resposta;
    }

    /**
     * Troca a imagem de um documento `IMAGEM` — multipart, `arquivo` em memória. O teto do Multer
     * é o limite da service **mais um byte**: o busboy recusa o arquivo que *atinge* `fileSize`, e
     * um arquivo de exatamente 10 MB é válido. O que passar do teto sai como 400 pelo
     * `ImagemDocumentoGrandeInterceptor`, declarado antes para envolver o `FileInterceptor`.
     */
    @Post("documento/:id/imagem")
    @UseInterceptors(ImagemDocumentoGrandeInterceptor, FileInterceptor("arquivo", OPCOES_UPLOAD_IMAGEM))
    async alterarImagem(
        @Param("id", ParseIntPipe) id: number,
        @UploadedFile() arquivo: Express.Multer.File | undefined,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoImagemAlteradaDto> {
        const documentoImagemAlterarDto: DocumentoImagemAlterarDto = {
            id: id,
            arquivo: montarArquivoImagem(arquivo),
        };

        const resposta = await this.documentoService.alterarImagemDocumento(documentoImagemAlterarDto, usuarioAtivo);

        return resposta;
    }
}
