import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import {
  CAMPANHA, criarTempoReal, ESPERA, EU, ficha, membro, resumo, rolagem,
} from "../../testing/campanha-de-teste";
import { agenteEmCombate, cenaDeTeste, combateDeTeste } from "../../testing/combate-de-teste";
import { usarInvestigacaoFalsa } from "../../../cena/testing/cena-de-teste";
import { MesaCampanha } from "../../componentes/mesa-campanha/mesa-campanha.component";
import {
  FichaFlutuante,
} from "../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component";
import { usarFichaFalsa } from "../../../ficha/testing/ficha-na-mesa-falsa";
import { ProjecaoPage } from "./projecao.page";

const PAINEL = "/campanha/7/painel-espectador";
const PREVIA = "/campanha/7/previa-jogador/3";

describe("ProjecaoPage", () => {
  const dorme = () => new Promise((resolver) => setTimeout(resolver, ESPERA));
  const { id, nome, descricao, naBase } = CAMPANHA;
  const campanha = { id, nome, descricao, naBase };
  const agente = (idFicha: number, nomeFicha: string, usuarioId: number) =>
    ({ ...resumo(idFicha, nomeFicha, usuarioId), defesa: 14, esquiva: 17, bloqueio: 21 });

  function montar(euSou: "MESTRE" | "ESPECTADOR", usuarioAlvoId?: string, naCena = false) {
    const tempoReal = criarTempoReal();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: TempoRealService, useValue: tempoReal },
        { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
      ],
    });
    usarFichaFalsa(MesaCampanha, FichaFlutuante);
    usarInvestigacaoFalsa(ProjecaoPage);
    const api = TestBed.inject(HttpTestingController);
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    const tela = TestBed.createComponent(ProjecaoPage);
    tela.componentRef.setInput("id", "7");
    if (usuarioAlvoId) tela.componentRef.setInput("usuarioAlvoId", usuarioAlvoId);
    tela.componentRef.setInput("naCena", naCena);
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    const pedir = (final: string) => api.expectOne(({ url }) => url.endsWith(final));
    const responder = (final: string, dados: object) => {
      pedir(final).flush({ sucesso: true, dados });
      tela.detectChanges();
    };
    const responderPrevia = (previa: object, cena: object | null = null) => {
      responder(PREVIA, previa);
      responder("/campanha/7/cena", cena ? [cena] : []);
      if (cena) responder("/cena/3", cena);
    };
    const membros = [
      membro(EU, "Eu", euSou),
      membro(3, "Colega", "JOGADOR", [ficha(30, "Ágata"), ficha(31, "Oculta")]),
    ];
    return {
      api, membros, navegar, pedir, raiz, responder, responderPrevia, tela, tempoReal,
    };
  }

  function montarPainel(euSou: "MESTRE" | "ESPECTADOR") {
    const montada = montar(euSou);
    montada.responder(PAINEL, {
      campanha, membros: montada.membros, fichas: [agente(30, "Ágata", 3)],
      rolagens: { itens: [rolagem(1, 30), rolagem(2, 30)], totalItens: 30 },
    });
    return montada;
  }

  it("o espectador vê os agentes abertos, com os números e a última rolagem, e nada para mudar", () => {
    const { raiz } = montarPainel("ESPECTADOR");
    const cartoes = [...raiz.querySelectorAll("app-cartao-mesa")];
    expect(cartoes).toHaveLength(1);
    for (const texto of ["Ágata", "Colega", "Defesa 14", "Esquiva 17", "Bloqueio 21", "Teste 1"]) {
      expect(cartoes[0].textContent!.replace(/\s+/g, " ")).toContain(texto);
    }
    expect(cartoes[0].querySelector("a, button, input")).toBeNull();
    expect(raiz.textContent).not.toContain("Oculta");
    expect(raiz.querySelector(".projecao__selo")!.textContent).toContain("Assistindo.");
    expect(raiz.querySelector("app-biblioteca-flutuante")).not.toBeNull();
  });

  const COMBATE = cenaDeTeste(combateDeTeste([agenteEmCombate(3, "Ágata", 12)]));

  it("a cena aparece para quem assiste e na prévia dela, sem botões", () => {
    const encontroAtivo = COMBATE.encontro;
    const painel = montar("ESPECTADOR");
    painel.responder(PAINEL, {
      campanha, membros: painel.membros, fichas: [], rolagens: { itens: [], totalItens: 0 },
      cenaAtiva: COMBATE, encontroAtivo,
    });
    const agora = (raiz: HTMLElement) => [...raiz.querySelector(".combate__agora")!.children]
      .map(({ textContent }) => textContent!.trim());
    expect(agora(painel.raiz)).toEqual(
      ["Age agora", "Ágata", "Você está assistindo a esta cena."],
    );
    for (const naCena of [false, true]) {
      TestBed.resetTestingModule();
      const previa = montar("MESTRE", "3", naCena);
      previa.responderPrevia({
        campanha, membros: previa.membros, fichas: [agente(30, "Ágata", 3)], rolagens: [],
        encontroAtivo,
      }, COMBATE);
      expect(previa.raiz.querySelector("app-combate-jogador button")).toBeNull();
      if (naCena) expect(agora(previa.raiz)).toEqual(["Sua vez", "Ágata"]);
      else {
        expect(previa.raiz.querySelector("app-combate-jogador")).toBeNull();
        expect(previa.raiz.querySelector('.jogador__cena a')!.getAttribute("href"))
          .toBe("/campanhas/7/previa/3/cena");
      }
    }
  });

  it("a Investigação chega pelo caminho de quem só assiste, também na prévia", () => {
    const cena = { ...COMBATE, tipo: "INVESTIGACAO", encontro: null };
    const painel = montar("ESPECTADOR");
    painel.responder(PAINEL, {
      campanha, membros: painel.membros, fichas: [], rolagens: { itens: [], totalItens: 0 },
      cenaAtiva: cena, encontroAtivo: null,
    });
    expect(painel.raiz.querySelector("app-investigacao")!.textContent)
      .toBe("investigação 3 ESPECTADOR");
    TestBed.resetTestingModule();
    const previa = montar("MESTRE", "3", true);
    previa.responderPrevia(
      { campanha, membros: previa.membros, fichas: [], rolagens: [], encontroAtivo: null }, cena,
    );
    expect(previa.raiz.querySelector("app-investigacao")!.textContent)
      .toBe("investigação 3 ESPECTADOR");
  });

  it("a prévia da cena espera o Mestre abrir uma", () => {
    const { membros, raiz, responderPrevia } = montar("MESTRE", "3", true);
    responderPrevia({ campanha, membros, fichas: [], rolagens: [], encontroAtivo: null });
    expect(raiz.querySelector("app-estado-vazio")!.textContent)
      .toContain("Nenhuma cena no momento.");
  });

  it("um aviso só pede outra leitura: o que ele traz não aparece", async () => {
    const { raiz, responder, tela, tempoReal } = montarPainel("ESPECTADOR");
    tempoReal.rolagemRegistrada$.next(rolagem(0, 31, { rotulo: "SEGREDO", nomeFicha: "Oculta" }));
    tela.detectChanges();
    expect(raiz.textContent).not.toContain("SEGREDO");
    await dorme();
    responder(PAINEL, {
      campanha, membros: [], fichas: [], rolagens: { itens: [rolagem(3, null)], totalItens: 1 },
    });
    expect(raiz.textContent).toContain("Teste 3");
    expect(raiz.textContent).not.toContain("SEGREDO");
  });

  it("carrega mais rolagens lendo mais itens de uma vez", async () => {
    const { pedir, raiz } = montarPainel("ESPECTADOR");
    raiz.querySelector<HTMLButtonElement>(".historico-rolagens__mais")!.click();
    await dorme();
    expect(pedir(PAINEL).request.params.get("itensPorPagina")).toBe("40");
  });

  it("o Mestre confere o painel do espectador com a saída da prévia à mão", () => {
    const { raiz } = montarPainel("MESTRE");
    expect(raiz.querySelector(".projecao__selo")!.textContent).toContain("Vendo como quem assiste.");
    expect(raiz.querySelector('a.projecao__sair[href="/campanhas/7"]')!.textContent)
      .toContain("Voltar a ser o Mestre");
    expect(raiz.querySelector("app-biblioteca-flutuante")).toBeNull();
  });

  it("na prévia de um jogador, a ficha dele abre só para ler, e a que ele não abre fica no resumo", () => {
    const { membros, raiz, responderPrevia, tela } = montar("MESTRE", "3");
    responderPrevia({
      campanha, fichas: [agente(30, "Ágata", 3)], rolagens: [rolagem(1, 30)],
      membros: [...membros, membro(4, "Outro", "JOGADOR", [ficha(40, "Vera")])],
    });
    expect(raiz.querySelector(".projecao__selo")!.textContent).toContain("Vendo como Colega.");
    expect(raiz.querySelector(".cartao-mesa--destaque")!.textContent).toContain("Ágata");
    expect(raiz.querySelector(".cartao-mesa__menu")).toBeNull();
    expect([...raiz.querySelectorAll('[role="tab"]')].map((aba) => aba.textContent!.trim()))
      .toEqual(["Mesa", "Esquadrão", "Rolagens"]);
    const fechadas = [...raiz.querySelectorAll("app-carteirinha")].map((c) => c.textContent);
    expect(fechadas).toHaveLength(2);
    expect(fechadas.join()).toContain("Vera");
    [...raiz.querySelectorAll("button")]
      .find(({ textContent }) => textContent!.trim() === "Abrir ficha")!.click();
    tela.detectChanges();
    expect(raiz.querySelector("app-ficha-na-mesa")!.textContent).toContain("ficha 30 só leitura");
  });

  it("quem deixou de assistir vai para a página da campanha", () => {
    const { navegar, pedir, tela } = montar("ESPECTADOR");
    pedir(PAINEL).flush(null, { status: 403, statusText: "Forbidden" });
    tela.detectChanges();
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 7], { replaceUrl: true });
  });

  it("sem internet, fica o que já estava", async () => {
    const { pedir, raiz, tela, tempoReal } = montarPainel("ESPECTADOR");
    tempoReal.reconexao$.next(undefined);
    await dorme();
    pedir(PAINEL).error(new ProgressEvent("x"));
    tela.detectChanges();
    expect(raiz.querySelectorAll("app-cartao-mesa")).toHaveLength(1);
  });
});
