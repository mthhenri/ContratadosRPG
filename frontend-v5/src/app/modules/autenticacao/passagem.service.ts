import { HttpClient, HttpContext, HttpStatusCode } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, map, tap } from "rxjs";
import { StandardResponse } from "@contratados-rpg/shared/interfaces";
import {
    UsuarioAutenticadoDto,
    UsuarioPassagemTrocarDto,
} from "@contratados-rpg/shared/dtos/usuario";

import { environment } from "../../../environments/environment";
import { ERROS_TRATADOS_NA_TELA } from "../../core/interceptors/error-handler.interceptor";
import { SessaoService } from "../../core/services/sessao.service";

/** Chegada de quem vem do site da 4.1.4 com a conta aberta (m13-04). */
@Injectable({ providedIn: "root" })
export class PassagemService {
    private readonly httpClient = inject(HttpClient);
    private readonly sessaoService = inject(SessaoService);

    /**
     * Troca o código de uso único por uma sessão deste site, no lugar da que houver. As recusas da API
     * aparecem na própria tela de entrada, e não em notificação.
     */
    trocar(dto: UsuarioPassagemTrocarDto): Observable<UsuarioAutenticadoDto> {
        return this.httpClient
            .post<StandardResponse<UsuarioAutenticadoDto>>(
                `${environment.apiBase}/autenticacao/passagem/trocar`,
                dto,
                {
                    context: new HttpContext().set(ERROS_TRATADOS_NA_TELA, [
                        HttpStatusCode.BadRequest,
                        HttpStatusCode.Forbidden,
                    ]),
                },
            )
            .pipe(
                map((resposta) => resposta.dados as UsuarioAutenticadoDto),
                tap((usuario) => this.sessaoService.substituirSessao(usuario)),
            );
    }
}
