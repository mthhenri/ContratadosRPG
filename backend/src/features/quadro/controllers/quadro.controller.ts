import { Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from "@nestjs/common";
import type {
    QuadroCategoriaAlteradaDto,
    QuadroCategoriaAlterarDto,
    QuadroCategoriaCriadaDto,
    QuadroCategoriaCriarDto,
    QuadroCategoriaExcluirDto,
    QuadroDocumentoReveladoDto,
    QuadroDocumentoRevelarDto,
    QuadroDto,
    QuadroFioAlteradoDto,
    QuadroFioAlterarDto,
    QuadroFioCriadoDto,
    QuadroFioCriarDto,
    QuadroFioExcluirDto,
    QuadroJogadoresPreviaRecuperarDto,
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
    QuadroLugarRemoverDto,
    QuadroNotaAlteradaDto,
    QuadroNotaAlterarDto,
    QuadroNotaCriadaDto,
    QuadroNotaCriarDto,
    QuadroNotaExcluirDto,
    QuadroPaginaCriadaDto,
    QuadroPaginaCriarDto,
    QuadroRecuperarDto,
    QuadroZonaAlteradaDto,
    QuadroZonaAlterarDto,
    QuadroZonaCriadaDto,
    QuadroZonaCriarDto,
    QuadroZonaExcluirDto,
} from "@contratados-rpg/shared/dtos/quadro";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { QuadroService } from "../services/quadro.service";

/**
 * Endpoints do quadro de investigação — rotas **protegidas**. Nenhuma recebe o cargo do quadro: a
 * service o decide pelo papel do usuário. Controller burra: só mescla o id da rota no DTO.
 */
@Controller()
@DocumentarController("Quadro")
export class QuadroController {
    constructor(private readonly quadroService: QuadroService) {}

    @Get("campanha/:campanhaId/quadro")
    recuperar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroDto> {
        const quadroRecuperarDto: QuadroRecuperarDto = {
            campanhaId: campanhaId,
        };

        const resposta = this.quadroService.recuperarQuadro(quadroRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Get("campanha/:campanhaId/quadro-jogadores")
    recuperarJogadores(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroDto> {
        const quadroRecuperarDto: QuadroRecuperarDto = {
            campanhaId: campanhaId,
        };

        const resposta = this.quadroService.recuperarQuadroJogadores(quadroRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Get("campanha/:campanhaId/quadro-jogadores/previa/:usuarioAlvoId")
    recuperarJogadoresPrevia(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @Param("usuarioAlvoId", ParseIntPipe) usuarioAlvoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroDto> {
        const quadroJogadoresPreviaRecuperarDto: QuadroJogadoresPreviaRecuperarDto = {
            campanhaId: campanhaId,
            usuarioAlvoId: usuarioAlvoId,
        };

        const resposta = this.quadroService.recuperarQuadroJogadoresPrevia(
            quadroJogadoresPreviaRecuperarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Post("campanha/:campanhaId/quadro-pagina")
    criarPagina(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: QuadroPaginaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroPaginaCriadaDto> {
        const quadroPaginaCriarDto: QuadroPaginaCriarDto = {
            campanhaId: campanhaId,
            titulo: dto.titulo,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            categoriaId: dto.categoriaId,
        };

        const resposta = this.quadroService.criarPagina(quadroPaginaCriarDto, usuarioAtivo);

        return resposta;
    }

    @Post("campanha/:campanhaId/quadro-nota")
    criarNota(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: QuadroNotaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroNotaCriadaDto> {
        const quadroNotaCriarDto: QuadroNotaCriarDto = {
            campanhaId: campanhaId,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            privado: dto.privado,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            rotacao: dto.rotacao,
            categoriaId: dto.categoriaId,
        };

        const resposta = this.quadroService.criarNota(quadroNotaCriarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-nota/:id")
    alterarNota(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroNotaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroNotaAlteradaDto> {
        const quadroNotaAlterarDto: QuadroNotaAlterarDto = {
            id: id,
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            privado: dto.privado,
        };

        const resposta = this.quadroService.alterarNota(quadroNotaAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete("quadro-nota/:id")
    excluirNota(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const quadroNotaExcluirDto: QuadroNotaExcluirDto = {
            id: id,
        };

        const resposta = this.quadroService.excluirNota(quadroNotaExcluirDto, usuarioAtivo);

        return resposta;
    }

    @Post("campanha/:campanhaId/quadro-lugar")
    criarLugar(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: QuadroLugarCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarCriadoDto> {
        const quadroLugarCriarDto: QuadroLugarCriarDto = {
            campanhaId: campanhaId,
            tipoItem: dto.tipoItem,
            itemId: dto.itemId,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            rotacao: dto.rotacao,
            categoriaId: dto.categoriaId,
        };

        const resposta = this.quadroService.criarLugar(quadroLugarCriarDto, usuarioAtivo);

        return resposta;
    }

    @Post("quadro-documento/:documentoId/revelar")
    revelarDocumento(
        @Param("documentoId", ParseIntPipe) documentoId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroDocumentoReveladoDto> {
        const quadroDocumentoRevelarDto: QuadroDocumentoRevelarDto = {
            documentoId: documentoId,
        };

        const resposta = this.quadroService.revelarDocumentoNoQuadro(quadroDocumentoRevelarDto, usuarioAtivo);

        return resposta;
    }

    @Post("quadro-lugar/:id/mestre")
    criarLugarMestre(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroLugarMestreCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarMestreCriadoDto> {
        const quadroLugarMestreCriarDto: QuadroLugarMestreCriarDto = {
            id: id,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const resposta = this.quadroService.criarLugarMestre(quadroLugarMestreCriarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-lugar/:id/posicao")
    alterarPosicaoLugar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroLugarPosicaoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarPosicaoAlteradaDto> {
        const quadroLugarPosicaoAlterarDto: QuadroLugarPosicaoAlterarDto = {
            id: id,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const resposta = this.quadroService.alterarPosicaoLugar(quadroLugarPosicaoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-lugar/:id/quando")
    alterarQuandoLugar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroLugarQuandoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarQuandoAlteradoDto> {
        const quadroLugarQuandoAlterarDto: QuadroLugarQuandoAlterarDto = {
            id: id,
            quando: dto.quando,
            linhaZonaId: dto.linhaZonaId,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const resposta = this.quadroService.alterarQuandoLugar(quadroLugarQuandoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-lugar/:id/categoria")
    alterarCategoriaLugar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroLugarCategoriaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarCategoriaAlteradaDto> {
        const quadroLugarCategoriaAlterarDto: QuadroLugarCategoriaAlterarDto = {
            id: id,
            categoriaId: dto.categoriaId,
        };

        const resposta = this.quadroService.alterarCategoriaLugar(quadroLugarCategoriaAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete("quadro-lugar/:id")
    removerLugar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const quadroLugarRemoverDto: QuadroLugarRemoverDto = {
            id: id,
        };

        const resposta = this.quadroService.removerLugar(quadroLugarRemoverDto, usuarioAtivo);

        return resposta;
    }

    @Post("campanha/:campanhaId/quadro-fio")
    criarFio(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: QuadroFioCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroFioCriadoDto> {
        const quadroFioCriarDto: QuadroFioCriarDto = {
            campanhaId: campanhaId,
            lugarOrigemId: dto.lugarOrigemId,
            lugarDestinoId: dto.lugarDestinoId,
            rotulo: dto.rotulo,
            duvida: dto.duvida,
            ancoraOrigem: dto.ancoraOrigem,
        };

        const resposta = this.quadroService.criarFio(quadroFioCriarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-fio/:id")
    alterarFio(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroFioAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroFioAlteradoDto> {
        const quadroFioAlterarDto: QuadroFioAlterarDto = {
            id: id,
            rotulo: dto.rotulo,
            duvida: dto.duvida,
            ancoraOrigem: dto.ancoraOrigem,
        };

        const resposta = this.quadroService.alterarFio(quadroFioAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete("quadro-fio/:id")
    excluirFio(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const quadroFioExcluirDto: QuadroFioExcluirDto = {
            id: id,
        };

        const resposta = this.quadroService.excluirFio(quadroFioExcluirDto, usuarioAtivo);

        return resposta;
    }

    @Post("campanha/:campanhaId/quadro-zona")
    criarZona(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: QuadroZonaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroZonaCriadaDto> {
        const quadroZonaCriarDto: QuadroZonaCriarDto = {
            campanhaId: campanhaId,
            tipo: dto.tipo,
            nome: dto.nome,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            largura: dto.largura,
        };

        const resposta = this.quadroService.criarZona(quadroZonaCriarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-zona/:id")
    alterarZona(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroZonaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroZonaAlteradaDto> {
        const quadroZonaAlterarDto: QuadroZonaAlterarDto = {
            id: id,
            nome: dto.nome,
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
            largura: dto.largura,
        };

        const resposta = this.quadroService.alterarZona(quadroZonaAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete("quadro-zona/:id")
    excluirZona(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const quadroZonaExcluirDto: QuadroZonaExcluirDto = {
            id: id,
        };

        const resposta = this.quadroService.excluirZona(quadroZonaExcluirDto, usuarioAtivo);

        return resposta;
    }

    @Post("campanha/:campanhaId/quadro-categoria")
    criarCategoria(
        @Param("campanhaId", ParseIntPipe) campanhaId: number,
        @BodyOrEmpty() dto: QuadroCategoriaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroCategoriaCriadaDto> {
        const quadroCategoriaCriarDto: QuadroCategoriaCriarDto = {
            campanhaId: campanhaId,
            nome: dto.nome,
            cor: dto.cor,
        };

        const resposta = this.quadroService.criarCategoria(quadroCategoriaCriarDto, usuarioAtivo);

        return resposta;
    }

    @Put("quadro-categoria/:id")
    alterarCategoria(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: QuadroCategoriaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<QuadroCategoriaAlteradaDto> {
        const quadroCategoriaAlterarDto: QuadroCategoriaAlterarDto = {
            id: id,
            nome: dto.nome,
            cor: dto.cor,
        };

        const resposta = this.quadroService.alterarCategoria(quadroCategoriaAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete("quadro-categoria/:id")
    excluirCategoria(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const quadroCategoriaExcluirDto: QuadroCategoriaExcluirDto = {
            id: id,
        };

        const resposta = this.quadroService.excluirCategoria(quadroCategoriaExcluirDto, usuarioAtivo);

        return resposta;
    }
}
