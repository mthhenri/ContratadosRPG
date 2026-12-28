import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";

import { motorRegrasInterceptor } from "./motor-regras.interceptor";

describe("motorRegrasInterceptor", () => {
  let http: HttpClient;
  let controle: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([motorRegrasInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controle.verify());

  it("informa a 5.0.0 em leitura e em gravação na API", () => {
    http.get("/usuario/perfil").subscribe();
    http.post("/autenticacao/login", {}).subscribe();

    for (const url of ["/usuario/perfil", "/autenticacao/login"]) {
      const pedido = controle.expectOne(url);
      expect(pedido.request.headers.get("X-Motor-Regras")).toBe("V5");
      pedido.flush({});
    }
  });

  it("não manda o cabeçalho a um endereço de fora", () => {
    http.get("https://exemplo.invalid/arquivo.json").subscribe();

    const pedido = controle.expectOne("https://exemplo.invalid/arquivo.json");
    expect(pedido.request.headers.has("X-Motor-Regras")).toBe(false);
    pedido.flush({});
  });
});
