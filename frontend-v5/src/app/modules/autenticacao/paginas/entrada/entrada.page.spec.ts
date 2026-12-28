import { Location } from "@angular/common";
import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import { errorHandlerInterceptor } from "../../../../core/interceptors/error-handler.interceptor";
import { SessaoService } from "../../../../core/services/sessao.service";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import { autenticacaoRoutes } from "../../autenticacao.routes";

@Component({ selector: "app-inicio-teste", template: "Início" })
class InicioTeste {}

describe("EntradaPage", () => {
    const TROCA = "/autenticacao/passagem/trocar";
    const conta = { token: "novo", id: 7, login: "a", nome: "A", tipo: TipoUsuarioEnum.TESTER };

    async function abrir(endereco: string, logado = false) {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([errorHandlerInterceptor])),
                provideHttpClientTesting(),
                provideRouter([
                    { path: "", pathMatch: "full", component: InicioTeste },
                    ...autenticacaoRoutes,
                ]),
            ],
        });
        const sessao = TestBed.inject(SessaoService);
        if (logado) sessao.substituirSessao({ ...conta, token: "antigo" });
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl(endereco);
        return {
            harness,
            sessao,
            raiz: harness.routeNativeElement!,
            http: TestBed.inject(HttpTestingController),
            location: TestBed.inject(Location),
        };
    }

    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it("tira o código do endereço, troca por uma sessão e abre o site", async () => {
        const { harness, sessao, http, location } = await abrir("/entrada#codigo=abc");
        expect(location.path(true)).toBe("/entrada");

        const pedido = http.expectOne(TROCA);
        expect(pedido.request.body).toEqual({ codigo: "abc" });
        pedido.flush({ sucesso: true, dados: conta, mensagem: "" });
        await harness.fixture.whenStable();

        expect(sessao.obterToken()).toBe("novo");
        expect(location.path(true)).toBe("");
    });

    it("mostra a recusa da API na tela, sem notificação, e oferece o login", async () => {
        const { harness, sessao, http, raiz } = await abrir("/entrada#codigo=abc");
        const notificar = vi.spyOn(TestBed.inject(NotificacaoService), "notificar");
        http.expectOne(TROCA).flush(
            { mensagem: "Este link de entrada venceu ou já foi usado" },
            { status: 400, statusText: "Bad Request" },
        );
        harness.detectChanges();

        expect(raiz.querySelector('[role="alert"]')?.textContent).toContain("venceu ou já foi usado.");
        expect(raiz.querySelector("a")?.getAttribute("href")).toBe("/login");
        expect(notificar).not.toHaveBeenCalled();
        expect(sessao.autenticado()).toBe(false);
    });

    it("sem código, não pede nada à API e mantém a conta que já estava aberta", async () => {
        const { http, raiz, sessao } = await abrir("/entrada", true);
        http.expectNone(TROCA);
        expect(raiz.querySelector('[role="alert"]')).not.toBeNull();
        expect(raiz.querySelector("a")?.getAttribute("href")).toBe("/");
        expect(sessao.obterToken()).toBe("antigo");
    });
});
