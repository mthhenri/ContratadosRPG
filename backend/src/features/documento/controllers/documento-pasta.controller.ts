import { Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from "@nestjs/common";
import type {
    DocumentoOrganizacaoRecuperadaDto,
    DocumentoOrganizacaoRecuperarDto,
    DocumentoPastaAlteradaDto,
    DocumentoPastaAlterarDto,
    DocumentoPastaCriadaDto,
    DocumentoPastaCriarDto,
    DocumentoPastaMoverDto,
    DocumentoPastaMovidaDto,
    DocumentoPastaRemoverDto,
    DocumentoPastaVinculoAlteradoDto,
    DocumentoPastaVinculoAlterarDto,
} from "@contratados-rpg/shared/dtos/documento";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { DocumentoPastaService } from "../services/documento-pasta.service";

/**
 * Endpoints das pastas da Biblioteca — rotas **protegidas**. A organização lida e escrita é a do
 * cargo do usuário (a service decide; nenhuma rota recebe a organização). Controller burra: só
 * mescla o id da rota no DTO e repassa à service.
 */
@Controller()
@DocumentarController("Documentos")
export class DocumentoPastaController {
    constructor(private readonly documentoPastaService: DocumentoPastaService) {}

    @Get("campanha/:campanhaId/documento-organizacao")
    async recuperarOrganizacao(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoOrganizacaoRecuperadaDto> {
        const documentoOrganizacaoRecuperarDto: DocumentoOrganizacaoRecuperarDto = {
            campanhaId: campanhaId,
        };

        const resposta = await this.documentoPastaService.recuperarOrganizacao(
            documentoOrganizacaoRecuperarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Post("campanha/:campanhaId/documento-pasta")
    async criar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: DocumentoPastaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoPastaCriadaDto> {
        const documentoPastaCriarDto: DocumentoPastaCriarDto = {
            campanhaId: campanhaId,
            nome: dto.nome,
            pastaMaeId: dto.pastaMaeId,
        };

        const resposta = await this.documentoPastaService.criarPasta(documentoPastaCriarDto, usuarioAtivo);

        return resposta;
    }

    @Put("documento-pasta/:id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: DocumentoPastaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoPastaAlteradaDto> {
        const documentoPastaAlterarDto: DocumentoPastaAlterarDto = {
            id: id,
            nome: dto.nome,
        };

        const resposta = await this.documentoPastaService.alterarPasta(documentoPastaAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Put("documento-pasta/:id/posicao")
    async mover(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: DocumentoPastaMoverDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoPastaMovidaDto> {
        const documentoPastaMoverDto: DocumentoPastaMoverDto = {
            id: id,
            pastaMaeId: dto.pastaMaeId,
            posicao: dto.posicao,
        };

        const resposta = await this.documentoPastaService.moverPasta(documentoPastaMoverDto, usuarioAtivo);

        return resposta;
    }

    @Delete("documento-pasta/:id")
    async remover(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const documentoPastaRemoverDto: DocumentoPastaRemoverDto = {
            id: id,
        };

        await this.documentoPastaService.removerPasta(documentoPastaRemoverDto, usuarioAtivo);
    }

    @Put("documento/:id/pasta")
    async alterarVinculo(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: DocumentoPastaVinculoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<DocumentoPastaVinculoAlteradoDto> {
        const documentoPastaVinculoAlterarDto: DocumentoPastaVinculoAlterarDto = {
            id: id,
            pastaId: dto.pastaId,
            posicao: dto.posicao,
        };

        const resposta = await this.documentoPastaService.alterarVinculo(documentoPastaVinculoAlterarDto, usuarioAtivo);

        return resposta;
    }
}
