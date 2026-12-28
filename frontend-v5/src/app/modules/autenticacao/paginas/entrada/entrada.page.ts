import { Location } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { StandardResponse } from "@contratados-rpg/shared/interfaces";

import { SessaoService } from "../../../../core/services/sessao.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { PassagemService } from "../../passagem.service";

const RECUSA_PADRAO = "Não foi possível entrar por este link";

/**
 * Chegada de quem vem do site da 4.1.4 com a conta aberta (m13-04). O código de uso único vem depois
 * do `#` e sai do endereço antes de qualquer pedido, para não ficar no histórico nem ser copiado.
 * Aceito, abre o site; recusado, a página diz o motivo e oferece o caminho de sempre.
 */
@Component({
    selector: "app-entrada-page",
    imports: [RouterLink, Botao, Cartao, EstadoVazio, Icone],
    templateUrl: "./entrada.page.html",
    styleUrl: "./entrada.page.scss",
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntradaPage {
    private readonly passagemService = inject(PassagemService);
    private readonly router = inject(Router);

    protected readonly autenticado = inject(SessaoService).autenticado;

    /** Motivo da recusa; `null` enquanto a API confere o código. */
    protected readonly recusa = signal<string | null>(null);

    constructor() {
        const parametros = new URLSearchParams(inject(ActivatedRoute).snapshot.fragment ?? "");
        const codigo = parametros.get("codigo");
        inject(Location).replaceState("/entrada");
        if (!codigo) {
            this.recusa.set("Este link de entrada está incompleto ou já foi usado");
            return;
        }
        this.passagemService.trocar({ codigo }).subscribe({
            next: () => void this.router.navigateByUrl("/", { replaceUrl: true }),
            error: (erro: HttpErrorResponse) => {
                const resposta = erro.error as StandardResponse | null;
                this.recusa.set(resposta?.mensagem ?? RECUSA_PADRAO);
            },
        });
    }
}
