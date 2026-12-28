import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { CenaStatusEnum } from "@contratados-rpg/shared/enums";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { CAMPANHA, criarTempoReal, EU, membro } from "../../../campanha/testing/campanha-de-teste";
import {
  JanelasMesa,
} from "../../../campanha/componentes/janelas-mesa/janelas-mesa.component";
import { cena } from "../../testing/cena-de-teste";
import { HubCenasPage } from "./hub.page";

describe("HubCenasPage", () => {
  const ATIVA = cena(1, "Porão", { status: CenaStatusEnum.ATIVA });
  const FUGA = cena(2, "Fuga");

  function montar(papel: string, cenas: readonly object[], nova?: string) {
    const tempoReal = criarTempoReal();
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: TempoRealService, useValue: tempoReal },
      { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
    ] });
    TestBed.overrideComponent(JanelasMesa, { set: { template: "", imports: [] } });
    const api = TestBed.inject(HttpTestingController);
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    const tela = TestBed.createComponent(HubCenasPage);
    tela.componentRef.setInput("campanhaId", "7");
    tela.componentRef.setInput("nova", nova);
    tela.detectChanges();
    const pedir = (final: string, metodo = "GET") => {
      const pedido = api.expectOne(({ url, method }) => url.endsWith(final) && method === metodo);
      return {
        corpo: pedido.request.body as unknown,
        responder: (dados: unknown) => {
          pedido.flush({ sucesso: true, dados });
          tela.detectChanges();
        },
      };
    };
    pedir("/campanha/7").responder(CAMPANHA);
    pedir("/campanha/7/membros").responder([membro(EU, "Eu", papel)]);
    pedir("/ficha").responder([]);
    pedir("/campanha/7/cena").responder(cenas);
    const raiz = tela.nativeElement as HTMLElement;
    const botao = (rotulo: string) => [...raiz.querySelectorAll<HTMLButtonElement>("button")]
      .find((um) => (um.getAttribute("aria-label") ?? um.textContent!.trim()) === rotulo);
    return { botao, navegar, pedir, raiz, tela };
  }

  it("o Mestre vê a cena em andamento, as planejadas na ordem e as encerradas", () => {
    const { botao, pedir, raiz } = montar("MESTRE", [
      ATIVA, FUGA, cena(3, "Arquivo"), cena(4, "Antiga", { status: CenaStatusEnum.ENCERRADA }),
    ]);
    expect([...raiz.querySelectorAll("a.cena")].map((um) => um.getAttribute("href"))).toEqual(
      [1, 2, 3, 4].map((id) => `/campanhas/7/cenas/${id}`),
    );
    expect(botao("Subir Fuga")!.disabled).toBe(true);
    botao("Descer Fuga")!.click();
    expect(pedir("/campanha/7/cena/ordem", "PUT").corpo).toEqual({ ordem: [3, 2] });
  });

  it("abrir uma planejada leva o Mestre até ela", async () => {
    const { botao, navegar, pedir } = montar("MESTRE", [FUGA]);
    botao("Abrir Fuga para a mesa")!.click();
    pedir("/cena/2/abrir", "POST").responder({});
    await new Promise((resolver) => setTimeout(resolver));
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 7, "cenas", 2], { replaceUrl: false });
  });

  it("“Nova cena” de outra tela abre a janela, e recarregar não a abre de novo", () => {
    const { navegar, raiz } = montar("MESTRE", [], "1");
    expect(raiz.querySelector("app-janela-cena")).not.toBeNull();
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 7, "cenas"], { replaceUrl: true });
  });

  it("quem joga vai direto para a cena em andamento, ou espera por uma", () => {
    const espera = montar("JOGADOR", []);
    expect(espera.raiz.textContent).toContain("Nenhuma cena no momento.");
    expect(espera.botao("Nova cena")).toBeUndefined();
    expect(espera.navegar).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const { navegar } = montar("JOGADOR", [ATIVA]);
    expect(navegar).toHaveBeenCalledExactlyOnceWith(
      ["/campanhas", 7, "cenas", 1], { replaceUrl: true },
    );
  });
});
