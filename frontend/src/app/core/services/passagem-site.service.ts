import { DOCUMENT } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { Injectable, computed, inject } from "@angular/core";
import { StandardResponse } from "@contratados-rpg/shared/interfaces";
import { UsuarioPassagemCriadaDto } from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import { environment } from "../../../environments/environment";
import { SessaoService } from "./sessao.service";

/**
 * Passagem para o site da 5.0.0 com a conta aberta (m13-04): pede à API um código de uso único e abre
 * o outro site com ele. O código vai depois do `#`, parte do endereço que o navegador não envia a
 * servidor nenhum.
 */
@Injectable({ providedIn: "root" })
export class PassagemSiteService {
    private readonly httpClient = inject(HttpClient);
    private readonly sessaoService = inject(SessaoService);
    private readonly janela = inject(DOCUMENT).defaultView;

    /** Só para tester e admin, e só onde o site novo tem endereço. Quem decide de fato é a API. */
    readonly disponivel = computed(() => {
        const tipo = this.sessaoService.usuario()?.tipo;
        return (
            this.recuperarEndereco() !== "" &&
            (tipo === TipoUsuarioEnum.TESTER || tipo === TipoUsuarioEnum.ADMIN)
        );
    });

    /** Troca de site na mesma aba. A falha já sai na notificação do `error-handler.interceptor`. */
    abrir(): void {
        this.httpClient
            .post<StandardResponse<UsuarioPassagemCriadaDto>>(
                `${environment.apiBase}/autenticacao/passagem`,
                {},
            )
            .subscribe({
                next: (resposta) => {
                    const { codigo } = resposta.dados as UsuarioPassagemCriadaDto;
                    this.irPara(`${this.recuperarEndereco()}/entrada#codigo=${codigo}`);
                },
                error: () => undefined,
            });
    }

    /** Pontos de substituição dos testes: a configuração do build e a troca de página. */
    protected recuperarEndereco(): string {
        return environment.enderecoSiteV5;
    }

    protected irPara(endereco: string): void {
        this.janela?.location.assign(endereco);
    }
}
