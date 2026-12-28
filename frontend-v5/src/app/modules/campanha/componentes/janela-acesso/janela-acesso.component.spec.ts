import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";

import { EU, ficha, membro } from "../../testing/campanha-de-teste";
import { JanelaAcesso } from "./janela-acesso.component";

describe("JanelaAcesso", () => {
  function montar() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(JanelaAcesso);
    const dono = membro(EU, "Eu", "JOGADOR", [ficha(10, "Zeca")]);
    tela.componentRef.setInput("agente", { membro: dono, resumo: ficha(10, "Zeca"), aberto: null });
    tela.componentRef.setInput("membros", [
      dono, membro(2, "Mestre", "MESTRE"), membro(3, "Colega", "JOGADOR"),
      membro(4, "Beto", "JOGADOR"), membro(5, "Visita", "ESPECTADOR"),
    ]);
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    const responder = (metodo: string, final: string, dados: unknown = null) => {
      const pedido = api.expectOne(({ method, url }) => method === metodo && url.endsWith(final));
      pedido.flush({ sucesso: true, dados });
      tela.detectChanges();
      return pedido.request.body as unknown;
    };
    const linhas = () => [...raiz.querySelectorAll(".acesso__textos")]
      .map(({ children }) => [...children].map(({ textContent }) => textContent).join(": "));
    const tocar = (rotulo: string) => {
      raiz.querySelector<HTMLButtonElement>(`[aria-label="${rotulo}"]`)!.click();
      tela.detectChanges();
    };
    return { api, linhas, raiz, responder, tela, tocar };
  }

  it("lista os outros jogadores, libera um e fecha para outro", () => {
    const { linhas, responder, tocar } = montar();
    responder("GET", "/ficha/10/acesso", [{ usuarioId: 3, nome: "Colega" }]);
    expect(linhas()).toEqual(["Beto: Não vê a ficha", "Colega: Pode ver a ficha"]);
    tocar("Mostrar a Beto");
    expect(responder("POST", "/ficha/10/acesso")).toEqual({ usuarioId: 4 });
    tocar("Deixar de mostrar a Colega");
    responder("DELETE", "/ficha/10/acesso/3");
    expect(linhas()).toEqual(["Beto: Pode ver a ficha", "Colega: Não vê a ficha"]);
  });

  it("se a mudança falhar, a linha fica como estava", () => {
    const { api, linhas, raiz, responder, tela, tocar } = montar();
    responder("GET", "/ficha/10/acesso", []);
    tocar("Mostrar a Beto");
    api.expectOne(({ method }) => method === "POST").error(new ProgressEvent("x"));
    tela.detectChanges();
    expect(linhas()[0]).toBe("Beto: Não vê a ficha");
    expect(raiz.querySelector("button:disabled")).toBeNull();
  });
});
