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
} from "@nestjs/common";
import type {
    BuscaCampanhaDto,
    BuscaCampanhaResultadoDto,
    PaginaCadernoAlterarDto,
    PaginaCadernoCriarDto,
    PaginaCadernoDto,
    PaginaCadernoEsquadraoAlteradaDto,
    PaginaCadernoEsquadraoAlterarDto,
    PaginaCadernoEsquadraoCriarDto,
    PaginaCadernoEsquadraoEstadoDto,
    PaginaCadernoExcluirDto,
    PaginaCadernoListarDto,
    PaginaCadernoMembroListarDto,
    PaginaCadernoPrivacidadeAlteradaDto,
    PaginaCadernoPrivacidadeAlterarDto,
    PaginaCadernoRecuperarDto,
    PaginaCadernoResumoDto,
} from "@contratados-rpg/shared/dtos/pagina-caderno";
import type { BuscaCampanhaFonteEnum } from "@contratados-rpg/shared/enums";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { BuscaCampanhaFontesPipe } from "../pipes/busca-campanha-fontes.pipe";
import { PaginaCadernoService } from "../services/pagina-caderno.service";

/** HTTP fino do caderno; a service é o único árbitro de papéis e autoria. */
@Controller()
@DocumentarController("Caderno")
export class PaginaCadernoController {
    constructor(private readonly paginaCadernoService: PaginaCadernoService) {}

    @Get("campanha/:campanhaId/caderno/paginas")
    async listar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoResumoDto[]> {
        const paginaCadernoListarDto: PaginaCadernoListarDto = {
            campanhaId: campanhaId,
        };

        const paginas = await this.paginaCadernoService.listarPaginas(paginaCadernoListarDto, usuarioAtivo);

        return paginas;
    }

    @Get("campanha/:campanhaId/caderno/esquadrao/paginas")
    async listarEsquadrao(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoResumoDto[]> {
        const paginaCadernoListarDto: PaginaCadernoListarDto = {
            campanhaId: campanhaId,
        };

        const paginas = await this.paginaCadernoService.listarPaginasEsquadrao(paginaCadernoListarDto, usuarioAtivo);

        return paginas;
    }

    @Get("campanha/:campanhaId/caderno/membros/:usuarioId/paginas")
    async listarMembro(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @Param("usuarioId", ParseIntPipe) usuarioId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoResumoDto[]> {
        const paginaCadernoMembroListarDto: PaginaCadernoMembroListarDto = {
            campanhaId: campanhaId,
            usuarioId: usuarioId,
        };

        const paginas = await this.paginaCadernoService.listarPaginasMembro(paginaCadernoMembroListarDto, usuarioAtivo);

        return paginas;
    }

    @Get("pagina-caderno/:id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoDto> {
        const paginaCadernoRecuperarDto: PaginaCadernoRecuperarDto = {
            id: id,
        };

        const pagina = await this.paginaCadernoService.recuperarPagina(paginaCadernoRecuperarDto, usuarioAtivo);

        return pagina;
    }

    @Post("campanha/:campanhaId/caderno/paginas")
    async criar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: PaginaCadernoCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoDto> {
        const paginaCadernoCriarDto: PaginaCadernoCriarDto = {
            campanhaId: campanhaId,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const pagina = await this.paginaCadernoService.criarPagina(paginaCadernoCriarDto, usuarioAtivo);

        return pagina;
    }

    @Post("campanha/:campanhaId/caderno/esquadrao/paginas")
    async criarEsquadrao(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: PaginaCadernoEsquadraoCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoEstadoDto> {
        const paginaCadernoEsquadraoCriarDto: PaginaCadernoEsquadraoCriarDto = {
            campanhaId: campanhaId,
            titulo: dto.titulo,
        };

        const criada = await this.paginaCadernoService.criarPaginaEsquadrao(
            paginaCadernoEsquadraoCriarDto,
            usuarioAtivo,
        );

        return criada;
    }

    @Get("pagina-caderno/:id/esquadrao/estado")
    async recuperarEstadoEsquadrao(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoEstadoDto> {
        const paginaCadernoRecuperarDto: PaginaCadernoRecuperarDto = {
            id: id,
        };

        const estado = await this.paginaCadernoService.recuperarEstadoPaginaEsquadrao(
            paginaCadernoRecuperarDto,
            usuarioAtivo,
        );

        return estado;
    }

    @Put("pagina-caderno/:id/esquadrao/alteracoes")
    async alterarEsquadrao(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: PaginaCadernoEsquadraoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoAlteradaDto> {
        const paginaCadernoEsquadraoAlterarDto: PaginaCadernoEsquadraoAlterarDto = {
            id: id,
            atualizacao: dto.atualizacao,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const alterada = await this.paginaCadernoService.alterarPaginaEsquadrao(
            paginaCadernoEsquadraoAlterarDto,
            usuarioAtivo,
        );

        return alterada;
    }

    @Delete("pagina-caderno/:id/esquadrao")
    async excluirEsquadrao(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const paginaCadernoExcluirDto: PaginaCadernoExcluirDto = {
            id: id,
        };

        await this.paginaCadernoService.excluirPaginaEsquadrao(paginaCadernoExcluirDto, usuarioAtivo);
    }

    @Put("pagina-caderno/:id/privacidade")
    async alterarPrivacidade(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: PaginaCadernoPrivacidadeAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoPrivacidadeAlteradaDto> {
        const paginaCadernoPrivacidadeAlterarDto: PaginaCadernoPrivacidadeAlterarDto = {
            id: id,
            privado: dto.privado,
            estado: dto.estado,
            updatedDate: dto.updatedDate,
        };

        const alterada = await this.paginaCadernoService.alterarPrivacidade(
            paginaCadernoPrivacidadeAlterarDto,
            usuarioAtivo,
        );

        return alterada;
    }

    @Put("pagina-caderno/:id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: PaginaCadernoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoDto> {
        const paginaCadernoAlterarDto: PaginaCadernoAlterarDto = {
            id: id,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            updatedDate: dto.updatedDate,
        };

        const pagina = await this.paginaCadernoService.alterarPagina(paginaCadernoAlterarDto, usuarioAtivo);

        return pagina;
    }

    @Delete("pagina-caderno/:id")
    async excluir(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const paginaCadernoExcluirDto: PaginaCadernoExcluirDto = {
            id: id,
        };

        await this.paginaCadernoService.excluirPagina(paginaCadernoExcluirDto, usuarioAtivo);
    }

    @Get("campanha/:campanhaId/busca")
    async buscar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @Query("termo") termo: string,
        @Query("fontes", new BuscaCampanhaFontesPipe())
        fontes: BuscaCampanhaFonteEnum[] | undefined,
        @Query("pagina", new DefaultValuePipe(1), ParseIntPipe) pagina: number,
        @Query("limite", new DefaultValuePipe(20), ParseIntPipe) limite: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<BuscaCampanhaResultadoDto>> {
        const buscaCampanhaDto: BuscaCampanhaDto = {
            campanhaId: campanhaId,
            termo: termo,
            fontes: fontes,
            pagina: pagina,
            limite: limite,
        };

        const resultados = await this.paginaCadernoService.buscarCampanha(buscaCampanhaDto, usuarioAtivo);

        return resultados;
    }
}
