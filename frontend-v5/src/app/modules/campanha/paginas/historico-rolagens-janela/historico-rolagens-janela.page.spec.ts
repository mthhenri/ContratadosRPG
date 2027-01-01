import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { criarTempoReal, EU, rolagem } from "../../testing/campanha-de-teste";
import { HistoricoRolagensJanelaPage } from "./historico-rolagens-janela.page";

describe("HistoricoRolagensJanelaPage", () => {
  function montar(origem?: string) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: TempoRealService, useValue: criarTempoReal() },
        { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
      ],
    });
    const tela = TestBed.createComponent(HistoricoRolagensJanelaPage);
    tela.componentRef.setInput("campanhaId", "7");
    tela.componentRef.setInput("origem", origem);
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    const responder = (final: string, dados: unknown) => {
      TestBed.inject(HttpTestingController).expectOne(({ url }) => url.endsWith(final))
        .flush({ sucesso: true, dados });
      tela.detectChanges();
    };
    return { raiz, responder, tela };
  }

  const leva = (quantas: number) => Array.from({ length: quantas }, (_, indice) => rolagem(indice + 1, 10));

  it("mostra o histórico de quem joga e volta para a campanha", () => {
    const { raiz, responder } = montar();
    responder("/campanha/7/rolagem", [rolagem(1, 10)]);
    expect(raiz.textContent).toContain("Teste 1");
    expect(raiz.querySelector('a[href="/campanhas/7"]')).not.toBeNull();
  });

  it("quem joga carrega o resto do histórico", () => {
    const { raiz, responder, tela } = montar();
    const botao = () => [...raiz.querySelectorAll("button")]
      .find(({ textContent }) => textContent?.includes("Carregar") || textContent?.includes("Carregando"));
    responder("/campanha/7/rolagem", leva(51));
    expect(raiz.querySelectorAll("li")).toHaveLength(50);
    botao()!.click();
    tela.detectChanges();
    expect(botao()!.disabled).toBe(true);
    const pedido = TestBed.inject(HttpTestingController).expectOne(({ url }) => url.endsWith("/campanha/7/rolagem"));
    expect(pedido.request.params.get("limite")).toBe("101");
    pedido.flush({ sucesso: true, dados: leva(60) });
    tela.detectChanges();
    expect(raiz.querySelectorAll("li")).toHaveLength(60);
    expect(botao()).toBeUndefined();
  });

  it("aberta por um painel de espectador, lê só o que ele vê", () => {
    const { raiz, responder } = montar("espectador");
    TestBed.inject(HttpTestingController).expectNone(({ url }) => url.endsWith("/rolagem"));
    responder("/campanha/7/painel-espectador", {
      campanha: { id: 7, nome: "Mesa", descricao: null, naBase: true }, fichas: [], membros: [],
      rolagens: { itens: [rolagem(2, null)], totalItens: 1 },
    });
    expect(raiz.textContent).toContain("Teste 2");
    expect(raiz.querySelector('a[href="/campanhas/7/espectador"]')).not.toBeNull();
  });
});
