import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { criarRascunho, gravarRascunho } from "../../rascunho-agente";
import { AcervoPage } from "./acervo.page";

const resumo = (id: number, nome: string) => ({
  id, nome, imagemUrl: null, cor: null, nivel: 3, classe: "COMBATENTE", arquetipo: "GUERREIRO",
  vidaAtual: 10, vidaMaxima: 40, energiaAtual: 5, energiaMaxima: 20,
});

describe("AcervoPage", () => {
  const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) => {
    await aoConfirmar();
    return true;
  });
  const respirar = () => new Promise((resolver) => setTimeout(resolver));

  function montar() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ConfirmacaoService, useValue: { confirmar } },
      ],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(AcervoPage);
    const raiz = tela.nativeElement as HTMLElement;
    const responder = (final: string, dados: unknown) => {
      api.expectOne(({ url }) => url.endsWith(final)).flush({ sucesso: true, dados });
      tela.detectChanges();
    };
    tela.detectChanges();
    return { api, tela, raiz, responder };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("lista em ordem alfabética, com a classe, o Nível e as duas barras", () => {
    const { raiz, responder } = montar();
    expect(raiz.querySelectorAll(".acervo__esqueleto")).toHaveLength(3);
    responder("/ficha/minhas", [resumo(2, "Zeca"), resumo(1, "Ágata")]);
    const nomes = [...raiz.querySelectorAll(".cartao-agente__nome")];
    expect(nomes.map(({ textContent }) => textContent)).toEqual(["Ágata", "Zeca"]);
    const cartao = raiz.querySelector("app-cartao-agente")!.textContent!.replace(/\s+/g, " ");
    expect(cartao).toContain("Combatente, Guerreiro · Nível 3");
    expect(cartao).toContain("Vida 10/40");
    expect(cartao).toContain("Energia 5/20");
    expect(raiz.querySelector("app-cartao-agente a")!.getAttribute("href")).toBe("/fichas/1");
  });

  it("leva à criação, e diz quando há uma pela metade neste aparelho", () => {
    const primeira = montar();
    primeira.responder("/ficha/minhas", []);
    expect(primeira.raiz.textContent).toContain("Nenhuma ficha ainda.");
    const acao = primeira.raiz.querySelector(".acervo__acao")!;
    expect(acao.getAttribute("href")).toBe("/fichas/nova");
    expect(acao.textContent).toContain("Criar ficha");
    TestBed.resetTestingModule();

    gravarRascunho(0, criarRascunho());
    expect(montar().raiz.querySelector(".acervo__acao")!.textContent)
      .toContain("Continuar a criação");
  });

  it("exclui depois de confirmar e tira da lista", async () => {
    const { api, raiz, responder, tela } = montar();
    responder("/ficha/minhas", [resumo(1, "Ágata"), resumo(2, "Zeca")]);
    raiz.querySelector<HTMLButtonElement>('[aria-label="Ações de Zeca"]')!.click();
    tela.componentInstance["executar"]("excluir");
    const pedido = api.expectOne(({ url }) => url.endsWith("/ficha/2"));
    expect(pedido.request.method).toBe("DELETE");
    pedido.flush({ sucesso: true, dados: null });
    await respirar();
    tela.detectChanges();
    expect(raiz.querySelectorAll("app-cartao-agente")).toHaveLength(1);
  });

  it("oferece tentar de novo quando a lista não abre", () => {
    const { api, raiz, responder, tela } = montar();
    api.expectOne(({ url }) => url.endsWith("/ficha/minhas"))
      .flush(null, { status: 500, statusText: "erro" });
    tela.detectChanges();
    expect(raiz.textContent).toContain("As fichas não abriram.");
    raiz.querySelector<HTMLButtonElement>("[estadoVazioAcao]")!.click();
    responder("/ficha/minhas", []);
    expect(raiz.textContent).toContain("Nenhuma ficha ainda.");
  });
});
