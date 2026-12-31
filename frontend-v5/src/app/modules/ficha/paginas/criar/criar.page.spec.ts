import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";

import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { criarRascunho, gravarRascunho, lerRascunho } from "../../rascunho-agente";
import { montarTela } from "../../testing/ficha-de-teste";
import { CriarPage } from "./criar.page";

describe("CriarPage", () => {
  const confirmar = vi.fn(() => Promise.resolve(true));

  function montar() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ConfirmacaoService, useValue: { confirmar } },
      ],
    });
    return { ...montarTela(CriarPage), api: TestBed.inject(HttpTestingController) };
  }

  async function criar(campanha?: string) {
    const montada = montar();
    const { api, clicar, digitar, raiz, tela } = montada;
    tela.componentRef.setInput("campanha", campanha);
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    clicar("Continuar");
    digitar("app-passo-agente app-campo input", "Agente");
    expect(raiz.querySelector(".resumo-criacao__nome")!.textContent).toBe("Agente");
    ["Continuar", "Continuar", "Continuar", "Continuar", "Continuar"].forEach(clicar);
    clicar("Criar ficha");
    api.expectOne(({ url }) => url.endsWith("/ficha/agente"))
      .flush({ sucesso: true, dados: { id: 9 } });
    await new Promise((resolver) => setTimeout(resolver));
    return { ...montada, navegar };
  }

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  });

  it("anda pelos sete passos, com o foco no título, e diz o que falta em cada um", () => {
    const { achar, clicar, ler, raiz } = montar();
    const titulos = [ler(".criar__secao")];
    while (achar("Continuar")) {
      clicar("Continuar");
      expect(document.activeElement === raiz.querySelector(".criar__secao")
        || !raiz.isConnected).toBe(true);
      titulos.push(ler(".criar__secao"));
    }
    expect(titulos).toEqual([
      "Começo", "Agente", "Atributos", "Habilidades", "Origem", "Equipamento", "Revisão",
    ]);
    const situacoes = [...raiz.querySelectorAll(".criar__passo")]
      .map((passo) => passo.querySelector(".criar__situacao")?.textContent ?? "");
    expect(situacoes).toEqual([
      "Pronto", "Falta algo", "Falta algo", "Falta algo", "Falta algo", "Falta algo", "",
    ]);
    expect(achar("Criar ficha")!.disabled).toBe(true);
    clicar("Ir a Origem");
    expect(ler(".criar__secao")).toBe("Origem");
    expect(raiz.querySelector('[aria-current="step"]')!.textContent).toContain("Origem");
  });

  it("no primeiro passo sai, depois volta, e diz o que falta junto dos botões", () => {
    const { achar, clicar, ler, raiz } = montar();
    expect(raiz.querySelector(".criar__sair")!.getAttribute("href")).toBe("/fichas");
    expect(achar("Voltar")).toBeFalsy();
    clicar("Continuar");
    expect(ler(".criar__dica")).toContain("Falta o nome");
    expect(raiz.querySelector(".criar__sair")).toBeNull();
    clicar("Voltar");
    expect(ler(".criar__secao")).toBe("Começo");
  });

  it("com o nome, cria a ficha e a abre no lugar da criação", async () => {
    const { navegar } = await criar();
    expect(navegar).toHaveBeenCalledWith(["/fichas", 9], { replaceUrl: true });
  });

  it("começada numa campanha, liga a ficha a ela e volta para lá", async () => {
    const { api, navegar, raiz } = await criar("7");
    expect(raiz.querySelector(".criar__voltar")!.getAttribute("href")).toBe("/campanhas/7");
    const pedido = api.expectOne(({ url }) => url.endsWith("/ficha/9/campanha"));
    expect(pedido.request.body).toEqual({ campanhaId: 7 });
    pedido.flush({ sucesso: true, dados: null });
    await new Promise((resolver) => setTimeout(resolver));
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 7], { replaceUrl: true });
  });

  it("se a campanha não aceitar, abre a ficha criada", async () => {
    const { api, navegar } = await criar("7");
    api.expectOne(({ url }) => url.endsWith("/ficha/9/campanha"))
      .flush(null, { status: 403, statusText: "Forbidden" });
    await new Promise((resolver) => setTimeout(resolver));
    expect(navegar).toHaveBeenCalledWith(["/fichas", 9], { replaceUrl: true });
  });

  it("retoma o rascunho deste aparelho, e começa de novo depois de confirmar", async () => {
    const vazio = criarRascunho();
    gravarRascunho(0, { ...vazio, ficha: { ...vazio.ficha, nome: "Antigo" } });
    const { clicar, ler, raiz, tela } = montar();
    expect(ler(".criar__retomado")).toContain("Continuando o rascunho");
    expect(ler(".resumo-criacao__nome")).toBe("Antigo");
    clicar("Começar de novo");
    await tela.whenStable();
    tela.detectChanges();
    expect(confirmar).toHaveBeenCalled();
    expect(ler(".resumo-criacao__nome")).toBe("Sem nome");
    expect(raiz.querySelector(".criar__retomado")).toBeNull();
    expect(lerRascunho(0)).toBeNull();
  });
});
