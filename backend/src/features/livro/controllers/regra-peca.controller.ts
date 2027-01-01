import { Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import type {
    LivroCodigoRecuperarDto,
    RegraPecaAlteradaDto,
    RegraPecaDuplicarDto,
    RegraPecaExcluirDto,
    RegraPecaPorCodigoRecuperarDto,
    RegraPecaRestaurarDto,
    RegraPecaCriadaDto,
    RegraPecaCriarDto,
    RegraPecaArvoreItemDto,
    RegraPecaDadosAlterarDto,
    RegraPecaDuplicadaDto,
    RegraPecaExcluidaDto,
    RegraPecaMovidaDto,
    RegraPecaNomeAlteradaDto,
    RegraPecaNomeAlterarDto,
    RegraPecaPosicaoAlterarDto,
    RegraPecaRecuperadaDto,
    RegraPecaRestauradaDto,
} from "@contratados-rpg/shared/dtos/livro";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { ActiveUser, BodyOrEmpty, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { RegraPecaService } from "../services/regra-peca.service";

/**
 * Edição da cópia de trabalho dos livros (m11-06) — só `ADMIN`. Controller burra: mescla o código e
 * o id da rota nos DTOs e repassa à service.
 */
@Controller("livros")
@DocumentarController("Livros de regras")
@TiposPermitidos(TipoUsuarioEnum.ADMIN)
export class RegraPecaController {
    constructor(private readonly regraPecaService: RegraPecaService) {}

    @Get(":codigo/pecas")
    async listar(@Param("codigo") codigo: string, @ActiveUser() usuarioAtivo: JwtPayload): Promise<RegraPecaArvoreItemDto[]> {
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: codigo,
        };

        const resposta = await this.regraPecaService.listarArvore(livroCodigoRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Post(":codigo/pecas")
    async criar(
        @Param("codigo") codigo: string,
        @BodyOrEmpty() dto: Omit<RegraPecaCriarDto, "codigo">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaCriadaDto> {
        const regraPecaCriarDto: RegraPecaCriarDto = {
            codigo: codigo,
            tipo: dto.tipo,
            pecaPaiId: dto.pecaPaiId,
            indice: dto.indice,
            dados: dto.dados,
            filhos: dto.filhos,
        };

        const resposta = await this.regraPecaService.criar(regraPecaCriarDto, usuarioAtivo);

        return resposta;
    }

    @Get(":codigo/pecas/:id")
    async recuperar(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaRecuperadaDto> {
        const regraPecaPorCodigoRecuperarDto: RegraPecaPorCodigoRecuperarDto = {
            codigo: codigo,
            id: id,
        };

        const resposta = await this.regraPecaService.recuperarPeca(regraPecaPorCodigoRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Patch(":codigo/pecas/:id/dados")
    async alterarDados(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: Omit<RegraPecaDadosAlterarDto, "codigo" | "id">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaAlteradaDto> {
        const regraPecaDadosAlterarDto: RegraPecaDadosAlterarDto = {
            codigo: codigo,
            id: id,
            dados: dto.dados,
            revisao: dto.revisao,
        };

        const resposta = await this.regraPecaService.alterarDados(regraPecaDadosAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Patch(":codigo/pecas/:id/nome")
    async alterarNome(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: Omit<RegraPecaNomeAlterarDto, "codigo" | "id">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaNomeAlteradaDto> {
        const regraPecaNomeAlterarDto: RegraPecaNomeAlterarDto = {
            codigo: codigo,
            id: id,
            nome: dto.nome,
            revisao: dto.revisao,
        };

        const resposta = await this.regraPecaService.alterarNome(regraPecaNomeAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Patch(":codigo/pecas/:id/posicao")
    async alterarPosicao(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: Omit<RegraPecaPosicaoAlterarDto, "codigo" | "id">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaMovidaDto> {
        const regraPecaPosicaoAlterarDto: RegraPecaPosicaoAlterarDto = {
            codigo: codigo,
            id: id,
            pecaPaiId: dto.pecaPaiId,
            indice: dto.indice,
            revisao: dto.revisao,
        };

        const resposta = await this.regraPecaService.alterarPosicao(regraPecaPosicaoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Post(":codigo/pecas/:id/duplicacoes")
    async duplicar(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaDuplicadaDto> {
        const regraPecaDuplicarDto: RegraPecaDuplicarDto = {
            codigo: codigo,
            id: id,
        };

        const resposta = await this.regraPecaService.duplicar(regraPecaDuplicarDto, usuarioAtivo);

        return resposta;
    }

    @Delete(":codigo/pecas/:id")
    async excluir(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @Query("revisao", ParseIntPipe) revisao: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaExcluidaDto> {
        const regraPecaExcluirDto: RegraPecaExcluirDto = {
            codigo: codigo,
            id: id,
            revisao: revisao,
        };

        const resposta = await this.regraPecaService.excluir(regraPecaExcluirDto, usuarioAtivo);

        return resposta;
    }

    @Post(":codigo/pecas/:id/restauracoes")
    async restaurar(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaRestauradaDto> {
        const regraPecaRestaurarDto: RegraPecaRestaurarDto = {
            codigo: codigo,
            id: id,
        };

        const resposta = await this.regraPecaService.restaurar(regraPecaRestaurarDto, usuarioAtivo);

        return resposta;
    }
}
