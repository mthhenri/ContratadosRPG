import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Injectable } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import { environment as producao } from "../../../environments/environment.production";
import { PassagemSiteService } from "./passagem-site.service";
import { SessaoService } from "./sessao.service";

@Injectable()
class PassagemSiteTeste extends PassagemSiteService {
    static endereco = "https://novo.teste";
    readonly destinos: string[] = [];

    protected override recuperarEndereco(): string {
        return PassagemSiteTeste.endereco;
    }

    protected override irPara(endereco: string): void {
        this.destinos.push(endereco);
    }
}

describe("PassagemSiteService", () => {
    function montar(tipo: TipoUsuarioEnum | null, endereco = "https://novo.teste") {
        localStorage.clear();
        PassagemSiteTeste.endereco = endereco;
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), PassagemSiteTeste],
        });
        if (tipo) {
            TestBed.inject(SessaoService)
                .substituirSessao({ token: "t", id: 1, login: "a", nome: "A", tipo });
        }
        return {
            servico: TestBed.inject(PassagemSiteTeste),
            http: TestBed.inject(HttpTestingController),
        };
    }

    afterEach(() => localStorage.clear());

    it.each([
        [TipoUsuarioEnum.TESTER, true],
        [TipoUsuarioEnum.ADMIN, true],
        [TipoUsuarioEnum.NORMAL, false],
        [null, false],
    ])("para %s, o link aparece: %s", (tipo, esperado) => {
        expect(montar(tipo).servico.disponivel()).toBe(esperado);
    });

    it("sem endereço do site novo, não aparece nem para admin, como em produção hoje", () => {
        expect(producao.enderecoSiteV5).toBe("");
        expect(montar(TipoUsuarioEnum.ADMIN, producao.enderecoSiteV5).servico.disponivel()).toBe(false);
    });

    it("pede o código e leva ao site novo com ele depois do #", () => {
        const { servico, http } = montar(TipoUsuarioEnum.TESTER);
        servico.abrir();
        const pedido = http.expectOne("/autenticacao/passagem");
        expect(pedido.request.method).toBe("POST");
        expect(servico.destinos).toEqual([]);

        pedido.flush({ sucesso: true, dados: { codigo: "abc-123" }, mensagem: "" });
        expect(servico.destinos).toEqual(["https://novo.teste/entrada#codigo=abc-123"]);
    });

    it("fica onde está se a API recusar", () => {
        const { servico, http } = montar(TipoUsuarioEnum.TESTER);
        servico.abrir();
        http.expectOne("/autenticacao/passagem")
            .flush({ mensagem: "não" }, { status: 403, statusText: "Forbidden" });
        expect(servico.destinos).toEqual([]);
    });
});
