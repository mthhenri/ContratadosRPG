import { Controller, Get, Header } from "@nestjs/common";
import type { LivroPacoteDto } from "@contratados-rpg/shared/dtos/livro";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { ActiveUser, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { LivroPacoteService } from "../services/livro-pacote.service";

@Controller("livros/pacotes")
@DocumentarController("Livros de regras")
export class LivroPacoteController {
    constructor(private readonly livroPacoteService: LivroPacoteService) {}

    @TiposPermitidos(TipoUsuarioEnum.ADMIN)
    @Header("Cache-Control", "no-store")
    @Get("publicados")
    async exportarPublicados(@ActiveUser() usuarioAtivo: JwtPayload): Promise<LivroPacoteDto> {
        const resposta = await this.livroPacoteService.exportarPublicados(usuarioAtivo);

        return resposta;
    }
}
