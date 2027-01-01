import { Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from "@nestjs/common";
import type {
    CampanhaAlteradaDto,
    CampanhaAlterarDto,
    CampanhaConviteEspectadorRegeneradoDto,
    CampanhaConviteEspectadorRegenerarDto,
    CampanhaConviteRegeneradoDto,
    CampanhaConviteRegenerarDto,
    CampanhaCriadaDto,
    CampanhaCriarDto,
    CampanhaEntradaDto,
    CampanhaEntrarDto,
    CampanhaEstadoAlteradaDto,
    CampanhaEstadoAlterarDto,
    CampanhaExcluirDto,
    CampanhaInternoAlterarDto,
    CampanhaInventarioDto,
    CampanhaInventarioItemAdicionarDto,
    CampanhaInventarioItemAlterarDto,
    CampanhaInventarioItemQuantidadeAjustarDto,
    CampanhaInventarioItemRemoverDto,
    CampanhaInventarioRecuperarDto,
    CampanhaListarDto,
    CampanhaMembroPapelAlteradoDto,
    CampanhaMembroPapelAlterarDto,
    CampanhaMembroRemoverDto,
    CampanhaMembroRemovidoDto,
    CampanhaMembroResumoDto,
    CampanhaMembrosListarDto,
    CampanhaMestreTransferidoDto,
    CampanhaMestreTransferirDto,
    CampanhaRecuperadaDto,
    CampanhaRecuperarDto,
    CampanhaResumoDto,
} from "@contratados-rpg/shared/dtos/campanha";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CampanhaService } from "../services/campanha.service";

/**
 * Endpoints de campanha (SYSTEM.SPEC §13). Rotas **protegidas** (sem `@Public()`): o
 * `JwtAuthGuard` global exige o JWT e o `@ActiveUser()` injeta o payload. Controller burra:
 * só expõe a rota e repassa à service (proibição #2), montando o DTO com o `id` do `@Param`
 * ou o `usuarioId` do token (microinteligência sancionada — §7.1).
 */
@Controller("campanha")
@DocumentarController("Campanhas")
export class CampanhaController {
    constructor(private readonly campanhaService: CampanhaService) {}

    @Post()
    async criar(
        @BodyOrEmpty() dto: CampanhaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaCriadaDto> {
        const resposta = await this.campanhaService.criarCampanha(dto, usuarioAtivo);

        return resposta;
    }

    @Get()
    async listar(
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaResumoDto[]> {
        const campanhaListarDto: CampanhaListarDto = {
            usuarioId: usuarioAtivo.sub,
        };

        const resposta = await this.campanhaService.listarCampanhas(campanhaListarDto);

        return resposta;
    }

    @Post("entrar")
    async entrar(
        @BodyOrEmpty() dto: CampanhaEntrarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaEntradaDto> {
        const resposta = await this.campanhaService.entrarCampanha(dto, usuarioAtivo);

        return resposta;
    }

    @Get(":id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaRecuperadaDto> {
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: id,
        };

        const resposta = await this.campanhaService.recuperarCampanha(campanhaRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Get(":id/membros")
    async listarMembros(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroResumoDto[]> {
        const campanhaMembrosListarDto: CampanhaMembrosListarDto = {
            campanhaId: id,
        };

        const resposta = await this.campanhaService.listarMembros(campanhaMembrosListarDto, usuarioAtivo);

        return resposta;
    }

    @Post(":id/convite/regenerar")
    async regenerarConvite(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaConviteRegeneradoDto> {
        const campanhaConviteRegenerarDto: CampanhaConviteRegenerarDto = {
            id: id,
        };

        const resposta = await this.campanhaService.regenerarConvite(campanhaConviteRegenerarDto, usuarioAtivo);

        return resposta;
    }

    /** Regenera o convite de espectador — independente do convite de jogador (m8-02). */
    @Post(":id/convite-espectador/regenerar")
    async regenerarConviteEspectador(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaConviteEspectadorRegeneradoDto> {
        const campanhaConviteEspectadorRegenerarDto: CampanhaConviteEspectadorRegenerarDto = {
            id: id,
        };

        const resposta = await this.campanhaService.regenerarConviteEspectador(
            campanhaConviteEspectadorRegenerarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    /** Troca o papel de um membro entre `JOGADOR` e `ESPECTADOR`, só o mestre pode (m8-02). */
    @Patch(":id/membro/:usuarioId/papel")
    async alterarPapelMembro(
        @Param("id", ParseIntPipe) id: number,
        @Param("usuarioId", ParseIntPipe) usuarioId: number,
        @BodyOrEmpty() dto: CampanhaMembroPapelAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroPapelAlteradoDto> {
        const campanhaMembroPapelAlterarDto: CampanhaMembroPapelAlterarDto = {
            id: id,
            usuarioId: usuarioId,
            papel: dto.papel,
        };

        const resposta = await this.campanhaService.alterarPapelMembro(campanhaMembroPapelAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete(":id/membro/:usuarioId")
    async removerMembro(
        @Param("id", ParseIntPipe) id: number,
        @Param("usuarioId", ParseIntPipe) usuarioId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroRemovidoDto> {
        const campanhaMembroRemoverDto: CampanhaMembroRemoverDto = {
            id: id,
            usuarioId: usuarioId,
        };

        const resposta = await this.campanhaService.removerMembro(campanhaMembroRemoverDto, usuarioAtivo);

        return resposta;
    }

    @Post(":id/mestre/transferir")
    async transferirMestre(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CampanhaMestreTransferirDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMestreTransferidoDto> {
        const campanhaMestreTransferirDto: CampanhaMestreTransferirDto = {
            id: id,
            novoMestreUsuarioId: dto.novoMestreUsuarioId,
        };

        const resposta = await this.campanhaService.transferirMestre(campanhaMestreTransferirDto, usuarioAtivo);

        return resposta;
    }

    @Put(":id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CampanhaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaAlteradaDto> {
        const campanhaInternoAlterarDto: CampanhaInternoAlterarDto = {
            id: id,
            nome: dto.nome,
            descricao: dto.descricao,
        };

        const resposta = await this.campanhaService.alterarCampanha(campanhaInternoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Put(":id/estado")
    async alterarEstado(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CampanhaEstadoAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaEstadoAlteradaDto> {
        const campanhaEstadoAlterarDto: CampanhaEstadoAlterarDto = {
            id: id,
            naBase: dto.naBase,
        };

        const resposta = await this.campanhaService.alterarEstado(campanhaEstadoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Delete(":id")
    async excluir(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const campanhaExcluirDto: CampanhaExcluirDto = {
            id: id,
        };

        await this.campanhaService.excluirCampanha(campanhaExcluirDto, usuarioAtivo);
    }

    @Get(":id/inventario")
    async listarInventario(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: id,
        };

        const resposta = await this.campanhaService.listarInventario(campanhaInventarioRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Post(":id/inventario/item")
    async adicionarItemInventario(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: CampanhaInventarioItemAdicionarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        const campanhaInventarioItemAdicionarDto: CampanhaInventarioItemAdicionarDto = {
            campanhaId: id,
            nome: dto.nome,
            categoria: dto.categoria,
            custo: dto.custo,
            peso: dto.peso,
            quantidade: dto.quantidade,
            descricao: dto.descricao,
            dano: dto.dano,
            informacao: dto.informacao,
            resistencia: dto.resistencia,
            bonus: dto.bonus,
            modificacoes: dto.modificacoes,
        };

        const resposta = await this.campanhaService.adicionarItemInventario(
            campanhaInventarioItemAdicionarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Patch(":id/inventario/item/:itemId")
    async alterarItemInventario(
        @Param("id", ParseIntPipe) id: number,
        @Param("itemId") itemId: string,
        @BodyOrEmpty() dto: CampanhaInventarioItemAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        const campanhaInventarioItemAlterarDto: CampanhaInventarioItemAlterarDto = {
            campanhaId: id,
            itemId: itemId,
            nome: dto.nome,
            custo: dto.custo,
            peso: dto.peso,
            descricao: dto.descricao,
        };

        const resposta = await this.campanhaService.alterarItemInventario(
            campanhaInventarioItemAlterarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Delete(":id/inventario/item/:itemId")
    async removerItemInventario(
        @Param("id", ParseIntPipe) id: number,
        @Param("itemId") itemId: string,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        const campanhaInventarioItemRemoverDto: CampanhaInventarioItemRemoverDto = {
            campanhaId: id,
            itemId: itemId,
        };

        const resposta = await this.campanhaService.removerItemInventario(
            campanhaInventarioItemRemoverDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Patch(":id/inventario/item/:itemId/quantidade")
    async ajustarQuantidadeItemInventario(
        @Param("id", ParseIntPipe) id: number,
        @Param("itemId") itemId: string,
        @BodyOrEmpty() dto: CampanhaInventarioItemQuantidadeAjustarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        const campanhaInventarioItemQuantidadeAjustarDto: CampanhaInventarioItemQuantidadeAjustarDto = {
            campanhaId: id,
            itemId: itemId,
            delta: dto.delta,
        };

        const resposta = await this.campanhaService.ajustarQuantidadeItemInventario(
            campanhaInventarioItemQuantidadeAjustarDto,
            usuarioAtivo,
        );

        return resposta;
    }
}
