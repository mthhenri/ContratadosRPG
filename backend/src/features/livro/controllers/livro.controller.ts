import { Controller, Get, Header, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import type {
    LivroCodigoRecuperarDto,
    LivroLeituraDto,
    LivroLeituraRecuperarDto,
    LivroListarDto,
    LivroMudancasPublicadasRecuperarDto,
    LivroVersaoPorCodigoRecuperarDto,
    LivroMudancasPublicadasDto,
    LivroPublicadoDto,
    LivroPublicarDto,
    LivroResumoDto,
    LivroVersaoRecuperadaDto,
    LivroVersaoResumoDto,
} from "@contratados-rpg/shared/dtos/livro";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { ActiveUser, AutenticacaoOpcional, BodyOrEmpty, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { LivroService } from "../services/livro.service";

/**
 * Endpoints dos livros de regras (m11-04). A leitura é aberta (`@AutenticacaoOpcional()`: sem login
 * lê a publicada; com login, o conteúdo varia por papel); histórico, versão por id e publicação são
 * só `ADMIN`. A resposta da leitura varia por papel, então o navegador nunca a guarda
 * (`Cache-Control: no-store`: o conteúdo muda com o token). Controller burra: só repassa.
 */
@Controller("livros")
@DocumentarController("Livros de regras")
export class LivroController {
    constructor(private readonly livroService: LivroService) {}

    @AutenticacaoOpcional()
    @Header("Cache-Control", "no-store")
    @Get()
    async listar(@ActiveUser() usuarioAtivo: JwtPayload | undefined): Promise<LivroResumoDto[]> {
        const livroListarDto: LivroListarDto = {
            tipoUsuario: usuarioAtivo?.tipo ?? null,
        };

        const resposta = await this.livroService.listarLivros(livroListarDto);

        return resposta;
    }

    @AutenticacaoOpcional()
    @Header("Cache-Control", "no-store")
    @Get(":codigo")
    async recuperar(
        @Param("codigo") codigo: string,
        @ActiveUser() usuarioAtivo: JwtPayload | undefined,
    ): Promise<LivroLeituraDto> {
        const livroLeituraRecuperarDto: LivroLeituraRecuperarDto = {
            codigo: codigo,
            tipoUsuario: usuarioAtivo?.tipo ?? null,
        };

        const resposta = await this.livroService.recuperarLivro(livroLeituraRecuperarDto);

        return resposta;
    }

    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    @Get(":codigo/versoes")
    async listarVersoes(
        @Param("codigo") codigo: string,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<LivroVersaoResumoDto[]> {
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: codigo,
        };

        const resposta = await this.livroService.listarVersoes(livroCodigoRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @AutenticacaoOpcional()
    @Header("Cache-Control", "no-store")
    @Get(":codigo/publicada")
    async recuperarPublicada(@Param("codigo") codigo: string): Promise<LivroLeituraDto> {
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: codigo,
        };

        const resposta = await this.livroService.recuperarPublicada(livroCodigoRecuperarDto);

        return resposta;
    }

    @AutenticacaoOpcional()
    @Header("Cache-Control", "no-store")
    @Get(":codigo/mudancas")
    async recuperarMudancasPublicadas(
        @Param("codigo") codigo: string,
        @Query(
            "origemId",
            new ParseIntPipe({
                optional: true,
            }),
        )
        origemId?: number,
    ): Promise<LivroMudancasPublicadasDto> {
        const livroMudancasPublicadasRecuperarDto: LivroMudancasPublicadasRecuperarDto = {
            codigo: codigo,
            origemId: origemId,
        };

        const resposta = await this.livroService.recuperarMudancasPublicadas(livroMudancasPublicadasRecuperarDto);

        return resposta;
    }

    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    @Get(":codigo/versoes/:id")
    async recuperarVersao(
        @Param("codigo") codigo: string,
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<LivroVersaoRecuperadaDto> {
        const livroVersaoPorCodigoRecuperarDto: LivroVersaoPorCodigoRecuperarDto = {
            codigo: codigo,
            id: id,
        };

        const resposta = await this.livroService.recuperarVersao(livroVersaoPorCodigoRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    @Post(":codigo/publicacoes")
    async publicar(
        @Param("codigo") codigo: string,
        @BodyOrEmpty() dto: Omit<LivroPublicarDto, "codigo">,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<LivroPublicadoDto> {
        const livroPublicarDto: LivroPublicarDto = {
            codigo: codigo,
            situacao: dto.situacao,
            numero: dto.numero,
            nota: dto.nota,
        };

        const resposta = await this.livroService.publicar(livroPublicarDto, usuarioAtivo);

        return resposta;
    }
}
