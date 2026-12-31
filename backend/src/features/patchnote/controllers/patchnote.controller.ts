import { Controller, Get, Header, Param, Post } from "@nestjs/common";
import type {
    PatchnoteCacheReiniciadoDto,
    PatchnoteRecuperadoDto,
    PatchnoteRecuperarDto,
    PatchnoteResumoDto,
} from "@contratados-rpg/shared/dtos/patchnote";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { Public, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import { PatchnoteService } from "../services/patchnote.service";

/** Cache curto do navegador — o de 24 h fica no service; este só evita rajadas de recarga. */
const CACHE_NAVEGADOR = "public, max-age=300";

/**
 * Endpoints dos patchnotes (pn-03) — leituras **públicas** (`@Public()`): a página `/patchnotes`
 * abre sem login. O reinício do cache (pn-06) é a exceção: autenticado e só `ADMIN`. Controller
 * burra: só repassa o `versao` da rota à service.
 */
@Controller("patchnote")
@DocumentarController("Patchnotes")
export class PatchnoteController {
    constructor(private readonly patchnoteService: PatchnoteService) {}

    @Public()
    @Header("Cache-Control", CACHE_NAVEGADOR)
    @Get()
    async listar(): Promise<PatchnoteResumoDto[]> {
        const patchnotes = await this.patchnoteService.listarPatchnotes();

        return patchnotes;
    }

    @Public()
    @Header("Cache-Control", CACHE_NAVEGADOR)
    @Get(":versao")
    async recuperar(@Param("versao") versao: string): Promise<PatchnoteRecuperadoDto> {
        const patchnoteRecuperarDto: PatchnoteRecuperarDto = {
            versao: versao,
        };

        const patchnote = await this.patchnoteService.recuperarPatchnote(patchnoteRecuperarDto);

        return patchnote;
    }

    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    @Post("cache/reiniciar")
    reiniciarCache(): PatchnoteCacheReiniciadoDto {
        const patchnoteCacheReiniciado = this.patchnoteService.reiniciarCache();

        return patchnoteCacheReiniciado;
    }
}
