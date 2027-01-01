import { Controller, Post } from "@nestjs/common";
import type { UsuarioAutenticadoDto, UsuarioImpersonarDto } from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { ActiveUser, BodyOrEmpty, TiposPermitidos } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { ImpersonacaoService } from "../services/impersonacao.service";

/** O endereço continua o da gestão de contas, que é de onde a tela chama. */
@Controller("usuario")
@DocumentarController("Usuários")
@TiposPermitidos(TipoUsuarioEnum.ADMIN)
export class ImpersonacaoController {
    constructor(private readonly impersonacaoService: ImpersonacaoService) {}

    @Post("admin/impersonar")
    async impersonar(
        @BodyOrEmpty() dto: UsuarioImpersonarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<UsuarioAutenticadoDto> {
        const usuarioAutenticado = await this.impersonacaoService.impersonar(dto, usuarioAtivo);

        return usuarioAutenticado;
    }
}
