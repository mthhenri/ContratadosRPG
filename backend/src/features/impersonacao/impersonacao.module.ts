import { Module } from "@nestjs/common";
import { SessionTokenModule } from "../../core/session/session-token.module";
import { UsuarioModule } from "../usuario/usuario.module";
import { ImpersonacaoController } from "./controllers/impersonacao.controller";
import { ImpersonacaoRepository } from "./repositories/impersonacao.repository";
import { ImpersonacaoService } from "./services/impersonacao.service";

/** Entrar com a conta de outra pessoa. Usa o `usuario`, que não sabe desta feature. */
@Module({
    imports: [UsuarioModule, SessionTokenModule],
    controllers: [ImpersonacaoController],
    providers: [ImpersonacaoRepository, ImpersonacaoService],
})
export class ImpersonacaoModule {}
