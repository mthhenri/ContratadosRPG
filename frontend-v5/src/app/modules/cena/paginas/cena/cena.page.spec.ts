import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter, Router } from "@angular/router";
import { CenaStatusEnum, CenaTipoEnum, EncontroStatusEnum } from "@contratados-rpg/shared/enums";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import {
  JanelasMesa,
} from "../../../campanha/componentes/janelas-mesa/janelas-mesa.component";
import {
  MesaCampanha,
} from "../../../campanha/componentes/mesa-campanha/mesa-campanha.component";
import {
  CAMPANHA, criarTempoReal, ESPERA, EU, ficha, membro, resumo, rolagem,
} from "../../../campanha/testing/campanha-de-teste";
import {
  agenteEmCombate, cenaDeTeste, combateDeTeste,
} from "../../../campanha/testing/combate-de-teste";
import { usarFichaFalsa } from "../../../ficha/testing/ficha-na-mesa-falsa";
import { usarInvestigacaoFalsa } from "../../testing/cena-de-teste";
import { CenaPage } from "./cena.page";

describe("CenaPage", () => {
  const COMBATE = combateDeTeste([agenteEmCombate(1, "Zeca", 12)]);
  const dorme = () => new Promise((resolver) => setTimeout(resolver, ESPERA));

  const leva = (quantas: number) => Array.from({ length: quantas }, (_, i) => rolagem(i + 1, 10));

  function montar(papel: string, cena: object | null, historico: object[] = []) {
    const tempoReal = criarTempoReal();
    const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar?: () => Promise<void> }) => {
      await aoConfirmar?.();
      return true;
    });
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: TempoRealService, useValue: tempoReal },
      { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
      { provide: ConfirmacaoService, useValue: { confirmar } },
    ] });
    usarFichaFalsa(MesaCampanha);
    usarInvestigacaoFalsa(CenaPage);
    TestBed.overrideComponent(JanelasMesa, { set: { template: "", imports: [] } });
    const api = TestBed.inject(HttpTestingController);
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    const tela = TestBed.createComponent(CenaPage);
    tela.componentRef.setInput("campanhaId", "7");
    tela.componentRef.setInput("cenaId", "3");
    tela.detectChanges();
    const pedir = (final: string, metodo = "GET") => {
      const pedido = api.expectOne(({ url, method }) => url.endsWith(final) && method === metodo);
      return {
        corpo: pedido.request.body as unknown,
        recusar: (status: number) => {
          pedido.flush(null, { status, statusText: "x" });
          tela.detectChanges();
        },
        responder: (dados: unknown = {}) => {
          pedido.flush({ sucesso: true, dados });
          tela.detectChanges();
        },
      };
    };
    pedir("/campanha/7").responder(CAMPANHA);
    pedir("/campanha/7/membros").responder([membro(EU, "Eu", papel, [ficha(10, "Zeca")])]);
    pedir("/ficha").responder([resumo(10, "Zeca", EU)]);
    pedir("/campanha/7/rolagem").responder(historico);
    pedir("/campanha/7/cena").responder(cena ? [cena] : []);
    if (cena) pedir("/cena/3").responder(cena);
    const raiz = tela.nativeElement as HTMLElement;
    const botao = (rotulo: string) => [...raiz.querySelectorAll<HTMLButtonElement>("button")]
      .find((um) => (um.getAttribute("aria-label") ?? um.textContent!.trim()) === rotulo);
    const tocar = (rotulo: string) => {
      botao(rotulo)!.click();
      tela.detectChanges();
    };
    const titulo = () => raiz.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim();
    return { api, botao, confirmar, navegar, pedir, raiz, tela, tempoReal, titulo, tocar };
  }

  it("na mesa da cena, o histórico carrega o resto", () => {
    const { api, botao, raiz, tela, tocar } = montar("MESTRE", cenaDeTeste(COMBATE), leva(51));
    const linhas = () => raiz.querySelectorAll("app-historico-rolagens-sidebar li[app-cartao-rolagem]");
    expect(linhas()).toHaveLength(50);
    tocar("Carregar mais");
    const pedido = api.expectOne(({ url }) => url.endsWith("/campanha/7/rolagem"));
    expect(pedido.request.params.get("limite")).toBe("101");
    pedido.flush({ sucesso: true, dados: leva(60) });
    tela.detectChanges();
    expect(linhas()).toHaveLength(60);
    expect(botao("Carregar mais")).toBeUndefined();
  });

  it("na Investigação, o pedido de mais rolagens chega à leitura", () => {
    const investigacao = cenaDeTeste(null, { tipo: CenaTipoEnum.INVESTIGACAO });
    const { api, tela } = montar("JOGADOR", investigacao, leva(51));
    const falsa = tela.debugElement.query(By.css("app-investigacao")).componentInstance;
    expect(falsa.temMais()).toBe(true);
    falsa.carregarMais.emit();
    tela.detectChanges();
    expect(falsa.carregandoMais()).toBe(true);
    api.expectOne(({ url }) => url.endsWith("/campanha/7/rolagem"));
  });

  it("o Mestre conduz a cena aberta e a encerra; depois ela fica só para ler", async () => {
    const cena = cenaDeTeste(COMBATE, { tipo: CenaTipoEnum.RESISTENCIA });
    const { botao, confirmar, pedir, raiz, titulo, tocar } = montar("MESTRE", cena);
    expect(titulo()).toBe("Resistência · Porão alagado");
    expect(raiz.querySelector("app-combate-mestre")!.textContent).toContain("Resistência");
    tocar("Encerrar cena");
    pedir("/cena/3/encerrar", "POST").responder();
    await dorme();
    expect(confirmar).toHaveBeenCalledOnce();
    pedir("/cena/3").responder({
      ...cena, status: CenaStatusEnum.ENCERRADA,
      encontro: { ...COMBATE, status: EncontroStatusEnum.ENCERRADO },
    });
    expect(raiz.querySelector("app-combate-mestre")).toBeNull();
    expect(raiz.querySelector(".cena__aviso")!.textContent).toContain("está encerrada");
    expect(raiz.querySelector("app-trilha-turnos")!.textContent).toContain("Encerrada");
    for (const rotulo of ["Encerrar cena", "Trocar tipo", "Abrir cena"]) {
      expect(botao(rotulo)).toBeUndefined();
    }
  });

  it("a planejada se monta antes, e só o Mestre a abre", async () => {
    const { botao, pedir, raiz, tocar } = montar("MESTRE", cenaDeTeste(
      { ...COMBATE, status: EncontroStatusEnum.MONTAGEM }, { status: CenaStatusEnum.PLANEJADA },
    ));
    expect(raiz.querySelector(".cena__status")!.textContent).toContain("Cena planejada");
    expect(botao("Iniciar combate")).toBeUndefined();
    tocar("Abrir cena");
    pedir("/cena/3/abrir", "POST").responder();
    await dorme();
    pedir("/cena/3").responder(cenaDeTeste({ ...COMBATE, status: EncontroStatusEnum.MONTAGEM }));
    expect(botao("Iniciar combate")).toBeDefined();
  });

  it("quem joga vê a mesma cena sem a condução, e troca de tela com ela", async () => {
    const { botao, pedir, raiz, tempoReal } = montar("JOGADOR", cenaDeTeste(COMBATE));
    expect(raiz.querySelector("app-combate-jogador")!.textContent).toContain("Sua vez");
    for (const rotulo of ["Encerrar cena", "Trocar tipo", "Rolar dados"]) {
      expect(botao(rotulo)).toBeUndefined();
    }
    const investigacao = cenaDeTeste(null, { tipo: CenaTipoEnum.INVESTIGACAO });
    tempoReal.cenaAlterada$.next({ campanhaId: 7 });
    await dorme();
    pedir("/cena/3").responder(investigacao);
    expect(raiz.querySelector("app-investigacao")!.textContent).toBe("investigação 3 JOGADOR");
    expect(raiz.querySelector("app-mesa-campanha")).toBeNull();
    expect(botao("Histórico de rolagens")).toBeUndefined();
  });

  it("quando a cena sai da vista de quem joga, ele volta à lista", async () => {
    const { navegar, pedir, tempoReal } = montar("JOGADOR", cenaDeTeste(COMBATE));
    tempoReal.cenaAlterada$.next({ campanhaId: 7 });
    await dorme();
    pedir("/cena/3").recusar(403);
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 7, "cenas"], { replaceUrl: true });
  });

  it("sem internet, a cena oferece tentar de novo", () => {
    const { pedir, raiz, tocar } = montar("MESTRE", null);
    pedir("/cena/3").recusar(503);
    expect(raiz.textContent).toContain("A cena não abriu.");
    tocar("Tentar de novo");
    pedir("/cena/3").responder(cenaDeTeste(COMBATE));
    expect(raiz.textContent).not.toContain("A cena não abriu.");
  });
});
