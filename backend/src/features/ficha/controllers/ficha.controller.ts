import {
    Controller,
    Delete,
    Get,
    Patch,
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
    FichaAcervoListarDto,
    FichaAcessoConcederDto,
    FichaAcessoConcedidoDto,
    FichaAcessoResumoDto,
    FichaAcessoRevogadoDto,
    FichaAcessoRevogarDto,
    FichaAcessosListarDto,
    FichaAlteradaDto,
    FichaAlterarDto,
    FichaCampanhaAtribuidaDto,
    FichaCampanhaAtribuirDto,
    FichaCampanhaInternoAtribuirDto,
    FichaCriadaDto,
    FichaCriarDto,
    FichaCriaturaAlteradaDto,
    FichaCriaturaAlterarDto,
    FichaCriaturaCriadaDto,
    FichaCriaturaCriarDto,
    FichaCriaturaInternoAlterarDto,
    FichaCriaturaRecuperadaDto,
    FichaCriaturaRecuperarDto,
    FichaDuplicarDto,
    FichaExcluirDto,
    FichaImagemAlteradaDto,
    FichaImagemAlterarDto,
    FichaImagemExcluirDto,
    FichaImportadaDto,
    FichaImportarDto,
    FichaInternoAlterarDto,
    FichaInventarioItemMandarParaBaseDto,
    FichaInventarioItemPegarDto,
    FichaListarDto,
    FichaMediasEsquadraoDto,
    FichaNpcAlteradaDto,
    FichaNpcAlterarDto,
    FichaNpcCriadaDto,
    FichaNpcCriarDto,
    FichaNpcInternoAlterarDto,
    FichaNpcRecuperadaDto,
    FichaNpcRecuperarDto,
    FichaNpcVitalidadeAlterarDto,
    FichaNpcVitalidadeInternoAlterarDto,
    FichaRecuperadaDto,
    FichaRecuperarDto,
    FichaResumoDto,
    FichaVitalidadeAlterarDto,
    FichaVitalidadeInternoAlterarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { montarArquivoImagem } from "../../../core/storage";
import { ActiveUser, BodyOrEmpty, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaService } from "../services/ficha.service";

/**
 * Endpoints da ficha de jogador (SYSTEM.SPEC §13). Rotas **protegidas** (sem `@Public()`): o
 * `JwtAuthGuard` global exige o JWT e o `@ActiveUser()` injeta o payload. Controller burra: só
 * expõe a rota e repassa à service (proibição #2), montando o DTO com o `id`/`campanhaId` do
 * `@Param`/`@Query` (microinteligência sancionada — §7.1). Permissões e validação vivem na service.
 */
@Controller("ficha")
@DocumentarController("Fichas")
export class FichaController {
    constructor(private readonly fichaService: FichaService) {}

    @Post()
    async criar(@BodyOrEmpty() dto: FichaCriarDto, @ActiveUser() usuarioAtivo: JwtPayload): Promise<FichaCriadaDto> {
        const resposta = await this.fichaService.criarFicha(dto, usuarioAtivo);

        return resposta;
    }

    @Get()
    async listar(
        @Query("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaResumoDto[]> {
        const fichaListarDto: FichaListarDto = {
            campanhaId: campanhaId,
        };

        const resposta = await this.fichaService.listarFichas(fichaListarDto, usuarioAtivo);

        return resposta;
    }

    /** O acervo (m3-28) — todas as fichas do autenticado, com e sem campanha. */
    @Get("minhas")
    async minhas(@ActiveUser() usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        const fichaAcervoListarDto: FichaAcervoListarDto = {
            usuarioId: usuarioAtivo.sub,
        };

        const resposta = await this.fichaService.listarAcervo(fichaAcervoListarDto);

        return resposta;
    }

    /**
     * Média de Nível/Prestígio dos agentes visíveis ao observador ("Iniciando um Novo Agente").
     * Mestre/jogador usam seu recorte; espectador não acessa. Literal antes de `:id`, como `minhas`.
     */
    @Get("medias-esquadrao")
    async mediasEsquadrao(
        @Query("campanhaId", ParseIntPipe) campanhaId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaMediasEsquadraoDto> {
        const fichaListarDto: FichaListarDto = {
            campanhaId: campanhaId,
        };

        const resposta = await this.fichaService.calcularMediasEsquadrao(fichaListarDto, usuarioAtivo);

        return resposta;
    }

    /**
     * ── Ficha de criatura (M4, `m4-03`) ──────────────────────────────────────────────────────
     * Segmento literal `criatura` — sem colisão com `:id` (número de segmentos diferente,
     * `criatura/:id` tem dois; `:id` sozinho, um), então a ordem de declaração não importa aqui
     * (diferente de `minhas` acima, que precisa vir antes de `:id` por serem o mesmo formato).
     * Exclusão (`DELETE /ficha/:id`) e acesso (`/ficha/:id/acesso*`) são agnósticos de tipo — a
     * criatura reusa essas rotas sem endpoint próprio (ver `FichaService`, seção "Ficha de criatura").
     */
    /** Importação administrativa do arquivo JSON exportado pelo acervo (só `ADMIN`). */
    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    @Post("importar")
    async importar(
        @BodyOrEmpty() dto: FichaImportarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaImportadaDto> {
        const resposta = await this.fichaService.importarFicha(dto, usuarioAtivo);

        return resposta;
    }

    @Post("criatura")
    async criarCriatura(
        @BodyOrEmpty() dto: FichaCriaturaCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaCriaturaCriadaDto> {
        const resposta = await this.fichaService.criarFichaCriatura(dto, usuarioAtivo);

        return resposta;
    }

    @Get("criatura/:id")
    async recuperarCriatura(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaCriaturaRecuperadaDto> {
        const fichaCriaturaRecuperarDto: FichaCriaturaRecuperarDto = {
            id: id,
        };

        const resposta = await this.fichaService.recuperarFichaCriatura(fichaCriaturaRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Put("criatura/:id")
    async alterarCriatura(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaCriaturaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaCriaturaAlteradaDto> {
        const fichaCriaturaInternoAlterarDto: FichaCriaturaInternoAlterarDto = {
            id: id,
            nome: dto.nome,
            cor: dto.cor,
            imagemFoco: dto.imagemFoco,
            oculta: dto.oculta,
            dados: dto.dados,
        };

        const resposta = await this.fichaService.alterarFichaCriatura(fichaCriaturaInternoAlterarDto, usuarioAtivo);

        return resposta;
    }

    /** NPC reusa imagem, acesso, exclusão e atribuição das rotas genéricas. */
    @Post("npc")
    async criarNpc(
        @BodyOrEmpty() dto: FichaNpcCriarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcCriadaDto> {
        const resposta = await this.fichaService.criarFichaNpc(dto, usuarioAtivo);

        return resposta;
    }

    @Get("npc/:id")
    async recuperarNpc(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcRecuperadaDto> {
        const fichaNpcRecuperarDto: FichaNpcRecuperarDto = {
            id: id,
        };

        const resposta = await this.fichaService.recuperarFichaNpc(fichaNpcRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Put("npc/:id")
    async alterarNpc(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaNpcAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcAlteradaDto> {
        const fichaNpcInternoAlterarDto: FichaNpcInternoAlterarDto = {
            id: id,
            nome: dto.nome,
            cor: dto.cor,
            imagemFoco: dto.imagemFoco,
            oculta: dto.oculta,
            dados: dto.dados,
        };

        const resposta = await this.fichaService.alterarFichaNpc(fichaNpcInternoAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Patch("npc/:id/vitalidade")
    async alterarVitalidadeNpc(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaNpcVitalidadeAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcAlteradaDto> {
        const fichaNpcVitalidadeInternoAlterarDto: FichaNpcVitalidadeInternoAlterarDto = {
            id: id,
            vidaAtual: dto.vidaAtual,
            energiaAtual: dto.energiaAtual,
            morrendo: dto.morrendo,
        };

        const resposta = await this.fichaService.alterarVitalidadeNpc(
            fichaNpcVitalidadeInternoAlterarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Get(":id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: id,
        };

        const resposta = await this.fichaService.recuperarFichaInteira(fichaRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Put(":id")
    async alterar(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAlteradaDto> {
        const fichaInternoAlterarDto: FichaInternoAlterarDto = {
            id: id,
            nome: dto.nome,
            cor: dto.cor,
            imagemFoco: dto.imagemFoco,
            oculta: dto.oculta,
            dados: dto.dados,
        };

        const resposta = await this.fichaService.alterarFicha(fichaInternoAlterarDto, usuarioAtivo);

        return resposta;
    }

    /** Altera exclusivamente Vida/Energia atual; a service autoriza e restringe o recorte. */
    @Patch(":id/vitalidade")
    async alterarVitalidade(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaVitalidadeAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAlteradaDto> {
        const fichaVitalidadeInternoAlterarDto: FichaVitalidadeInternoAlterarDto = {
            id: id,
            estado: dto,
        };

        const resposta = await this.fichaService.alterarVitalidade(fichaVitalidadeInternoAlterarDto, usuarioAtivo);

        return resposta;
    }

    /**
     * Troca o avatar da ficha (m3-62) — multipart, por isso um endpoint dedicado fora do
     * `PUT /ficha/:id` genérico. `arquivo` chega em memória (`FileInterceptor`, sem `dest` —
     * `Express.Multer.File.buffer`); a controller só monta o DTO com o `id`/conteúdo bruto do
     * upload (microinteligência sancionada — §7.1). Validação de MIME/tamanho e permissão vivem
     * na service.
     */
    @Post(":id/imagem")
    @UseInterceptors(FileInterceptor("arquivo"))
    async alterarImagem(
        @Param("id", ParseIntPipe) id: number,
        @UploadedFile() arquivo: Express.Multer.File | undefined,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaImagemAlteradaDto> {
        const fichaImagemAlterarDto: FichaImagemAlterarDto = {
            id: id,
            arquivo: montarArquivoImagem(arquivo),
        };

        const resposta = await this.fichaService.alterarImagem(fichaImagemAlterarDto, usuarioAtivo);

        return resposta;
    }

    /** Remove o avatar da ficha (m3-62) — exclui o arquivo do armazenamento e limpa `imagemUrl`. */
    @Delete(":id/imagem")
    async excluirImagem(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaImagemAlteradaDto> {
        const fichaImagemExcluirDto: FichaImagemExcluirDto = {
            id: id,
        };

        const resposta = await this.fichaService.excluirImagem(fichaImagemExcluirDto, usuarioAtivo);

        return resposta;
    }

    @Delete(":id")
    async excluir(@Param("id", ParseIntPipe) id: number, @ActiveUser() usuarioAtivo: JwtPayload): Promise<void> {
        const fichaExcluirDto: FichaExcluirDto = {
            id: id,
        };

        await this.fichaService.excluirFicha(fichaExcluirDto, usuarioAtivo);
    }

    @Post(":id/duplicar")
    async duplicar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaCriadaDto> {
        const fichaDuplicarDto: FichaDuplicarDto = {
            id: id,
        };

        const resposta = await this.fichaService.duplicarFicha(fichaDuplicarDto, usuarioAtivo);

        return resposta;
    }

    /** Move a ficha entre o acervo solto e uma campanha (m3-28) — `campanhaId: null` desatribui. */
    @Put(":id/campanha")
    async atribuirCampanha(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaCampanhaAtribuirDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaCampanhaAtribuidaDto> {
        const fichaCampanhaInternoAtribuirDto: FichaCampanhaInternoAtribuirDto = {
            id: id,
            campanhaId: dto.campanhaId,
        };

        const resposta = await this.fichaService.atribuirCampanha(fichaCampanhaInternoAtribuirDto, usuarioAtivo);

        return resposta;
    }

    @Post(":id/inventario/item/pegar")
    async pegarItemInventario(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: Omit<FichaInventarioItemPegarDto, "fichaId">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        const fichaInventarioItemPegarDto: FichaInventarioItemPegarDto = {
            fichaId: id,
            campanhaItemId: dto.campanhaItemId,
            quantidade: dto.quantidade,
        };

        const resposta = await this.fichaService.pegarItemInventario(fichaInventarioItemPegarDto, usuarioAtivo);

        return resposta;
    }

    @Post(":id/inventario/item/mandar-para-base")
    async mandarItemInventarioParaBase(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: Omit<FichaInventarioItemMandarParaBaseDto, "fichaId">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        const fichaInventarioItemMandarParaBaseDto: FichaInventarioItemMandarParaBaseDto = {
            fichaId: id,
            indice: dto.indice,
            quantidade: dto.quantidade,
        };

        const resposta = await this.fichaService.mandarItemInventarioParaBase(
            fichaInventarioItemMandarParaBaseDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Get(":id/acesso")
    async listarAcessos(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAcessoResumoDto[]> {
        const fichaAcessosListarDto: FichaAcessosListarDto = {
            fichaId: id,
        };

        const resposta = await this.fichaService.listarAcessos(fichaAcessosListarDto, usuarioAtivo);

        return resposta;
    }

    @Post(":id/acesso")
    async concederAcesso(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: FichaAcessoConcederDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAcessoConcedidoDto> {
        const fichaAcessoConcederDto: FichaAcessoConcederDto = {
            fichaId: id,
            usuarioId: dto.usuarioId,
        };

        const resposta = await this.fichaService.concederAcesso(fichaAcessoConcederDto, usuarioAtivo);

        return resposta;
    }

    @Delete(":id/acesso/:usuarioId")
    async revogarAcesso(
        @Param("id", ParseIntPipe) id: number,
        @Param("usuarioId", ParseIntPipe) usuarioId: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<FichaAcessoRevogadoDto> {
        const fichaAcessoRevogarDto: FichaAcessoRevogarDto = {
            fichaId: id,
            usuarioId: usuarioId,
        };

        const resposta = await this.fichaService.revogarAcesso(fichaAcessoRevogarDto, usuarioAtivo);

        return resposta;
    }
}
