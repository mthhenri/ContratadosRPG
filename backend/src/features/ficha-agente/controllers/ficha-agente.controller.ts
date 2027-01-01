import { Controller, Get, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import type { FichaLeituraDto, FichaRecuperarDto, FichaResumoDto } from "@contratados-rpg/shared/dtos/ficha";
import type {
    FichaAgenteAlterarDto,
    FichaAgenteCopiaCriarDto,
    FichaAgenteCriarDto,
    FichaAgenteHistoricoListarDto,
    FichaAgenteOriginalResumoDto,
    FichaAgenteRecuperadaDto,
    FichaAgenteRestaurarDto,
    FichaAgenteRevisaoDto,
    FichaAgenteRevisoesDto,
    FichaAgenteRevisoesListarDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaAgenteService } from "../services/ficha-agente.service";
import { FichaCopiaService } from "../services/ficha-copia.service";

/** `antesDe` é a única consulta que pode faltar. */
const OPCOES_ANTES_DE = {
    optional: true,
};

/** Rotas da ficha de agente 5.0.0 (m13-05). Permissão, conferência e gravação são da service. */
@Controller("ficha/agente")
@DocumentarController("Fichas")
export class FichaAgenteController {
    constructor(
        private readonly fichaAgenteService: FichaAgenteService,
        private readonly fichaCopiaService: FichaCopiaService,
    ) {}

    @Post()
    async criar(
        @BodyOrEmpty() dto: FichaAgenteCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        const ficha = await this.fichaAgenteService.criarFicha(dto, usuarioAtivo);

        return ficha;
    }

    /** Traz uma ficha da 4.1.4 (m14-02). */
    @Post("copias")
    async trazer(
        @BodyOrEmpty() dto: FichaAgenteCopiaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        const copia = await this.fichaCopiaService.trazerFicha(dto, usuarioAtivo);

        return copia;
    }

    /** As fichas da 4.1.4 que dá para trazer. */
    @Get("originais")
    async listarOriginais(@ActiveUser() usuarioAtivo: JwtPayload): Promise<readonly FichaAgenteOriginalResumoDto[]> {
        const originais = await this.fichaCopiaService.listarOriginais(usuarioAtivo);

        return originais;
    }

    /** As cópias que quem pediu edita por ser o Mestre. */
    @Get("copias")
    async listarCopias(@ActiveUser() usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        const copias = await this.fichaCopiaService.listarCopiasParaMestre(usuarioAtivo);

        return copias;
    }

    @Get(":id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: id,
        };

        const ficha = await this.fichaAgenteService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);

        return ficha;
    }

    /** A ficha da 4.1.4 de onde a cópia veio, só para ler (m14-03). */
    @Get(":id/original")
    async lerOriginal(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaLeituraDto> {
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: id,
        };

        const original = await this.fichaCopiaService.lerOriginal(fichaRecuperarDto, usuarioAtivo);

        return original;
    }

    @Post(":id/mudancas")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaAgenteAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const fichaAgenteAlterarDto: FichaAgenteAlterarDto = {
            id: id,
            codigo: dto?.codigo,
            revisao: dto?.revisao,
            mudancas: dto?.mudancas,
        };

        const revisoes = await this.fichaAgenteService.alterarFicha(fichaAgenteAlterarDto, usuarioAtivo);

        return revisoes;
    }

    /** O que mudou desde uma revisão, para a tela que ficou sem conexão. */
    @Get(":id/mudancas")
    async listarRevisoes(
        @Param("id", ParseIntPipe) id: number,
        @Query("depoisDe", ParseIntPipe) depoisDe: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const fichaAgenteRevisoesListarDto: FichaAgenteRevisoesListarDto = {
            id: id,
            depoisDe: depoisDe,
        };

        const revisoes = await this.fichaAgenteService.listarRevisoes(fichaAgenteRevisoesListarDto, usuarioAtivo);

        return revisoes;
    }

    /** As mudanças mais novas primeiro, só para quem edita a ficha. */
    @Get(":id/historico")
    async listarHistorico(
        @Param("id", ParseIntPipe) id: number,
        @Query("antesDe", new ParseIntPipe(OPCOES_ANTES_DE)) antesDe: number | undefined,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisaoDto[]> {
        const fichaAgenteHistoricoListarDto: FichaAgenteHistoricoListarDto = {
            id: id,
            antesDe: antesDe,
        };

        const historico = await this.fichaAgenteService.listarHistorico(fichaAgenteHistoricoListarDto, usuarioAtivo);

        return historico;
    }

    @Post(":id/restaurar")
    async restaurar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaAgenteRestaurarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const fichaAgenteRestaurarDto: FichaAgenteRestaurarDto = {
            id: id,
            codigo: dto?.codigo,
            revisao: dto?.revisao,
        };

        const revisoes = await this.fichaAgenteService.restaurarFicha(fichaAgenteRestaurarDto, usuarioAtivo);

        return revisoes;
    }
}
