import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import type { ContextoNavegacao } from "../navegacao/gavetas";
import { BarraLateral, CHAVE_BARRA } from "./barra-lateral.component";

const CONTEXTO: ContextoNavegacao = {
  usuario: { nome: "Nina", tipo: TipoUsuarioEnum.NORMAL },
  campanha: { id: 5, nome: "Turno da Noite", papel: "MESTRE" },
  ficha: null,
  versao: "1.0.0",
  versaoNova: false,
};

describe("BarraLateral", () => {
  function montar(contexto = CONTEXTO) {
    TestBed.configureTestingModule({
      imports: [BarraLateral],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(BarraLateral);
    fixture.componentRef.setInput("contexto", contexto);
    fixture.componentRef.setInput("versaoRegras", "5.0.0");
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const puxar = (id: string) =>
      raiz.querySelector<HTMLButtonElement>(`[data-gaveta="${id}"] .barra-lateral__puxar`)!;
    const clicar = (alvo: HTMLElement) => {
      alvo.click();
      fixture.detectChanges();
    };
    const botao = (rotulo: string) =>
      [...raiz.querySelectorAll("button")].find(
        (candidato) =>
          candidato.textContent?.trim() === rotulo ||
          candidato.getAttribute("aria-label") === rotulo,
      )!;
    return { fixture, raiz, puxar, clicar, botao };
  }

  const itens = (raiz: HTMLElement) =>
    [...raiz.querySelectorAll("app-item-gaveta")].map((item) => item.textContent?.trim());

  afterEach(() => localStorage.clear());

  it("nasce com a gaveta da campanha aberta, uma por vez", () => {
    const { raiz, puxar, clicar } = montar();

    expect(itens(raiz)).toContain("Calendário");
    expect(itens(raiz)).not.toContain("Fichas");

    clicar(puxar("contratados"));
    expect(itens(raiz)).toEqual(["Campanhas", "Fichas"]);

    clicar(puxar("contratados"));
    expect(itens(raiz)).toEqual([]);
  });

  it("recolhe, lembra a escolha e abre de novo pelo botão do pé", () => {
    const { raiz, clicar, botao } = montar();

    clicar(botao("Recolher"));
    expect(localStorage.getItem(CHAVE_BARRA)).toBe("recolhida");
    expect(raiz.classList).toContain("barra-lateral--recolhida");
    expect(itens(raiz)).toEqual([]);

    clicar(botao("Abrir o menu"));
    expect(localStorage.getItem(CHAVE_BARRA)).toBe("aberta");
  });

  it("recolhida, abre a gaveta ao lado, e o Escape fecha devolvendo o foco", () => {
    localStorage.setItem(CHAVE_BARRA, "recolhida");
    const { fixture, raiz, puxar, clicar } = montar();

    clicar(puxar("contratados"));
    expect(raiz.querySelector(".barra-lateral__ao-lado")?.textContent).toContain("Fichas");
    expect(raiz.classList).toContain("barra-lateral--recolhida");

    puxar("contratados").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    fixture.detectChanges();

    expect(raiz.querySelector(".barra-lateral__ao-lado")).toBeNull();
    expect(document.activeElement).toBe(puxar("contratados"));
  });

  it("diz as regras no pé", () => {
    const { raiz } = montar();

    expect(raiz.querySelector(".barra-lateral__regras")?.textContent?.trim()).toBe("Regras 5.0.0");
  });
});
