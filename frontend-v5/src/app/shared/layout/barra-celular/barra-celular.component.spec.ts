import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import type { ContextoNavegacao } from "../navegacao/gavetas";
import { BarraCelular } from "./barra-celular.component";

const CONTEXTO: ContextoNavegacao = {
  usuario: { nome: "Nina", tipo: TipoUsuarioEnum.NORMAL },
  campanha: null,
  ficha: null,
  versao: "1.0.0",
  versaoNova: false,
};

describe("BarraCelular", () => {
  function montar() {
    TestBed.configureTestingModule({
      imports: [BarraCelular],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(BarraCelular);
    fixture.componentRef.setInput("contexto", CONTEXTO);
    fixture.componentRef.setInput("versaoRegras", "5.0.0");
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const mais = raiz.querySelector<HTMLButtonElement>(".barra-celular__mais-gatilho")!;
    const abrir = () => {
      mais.click();
      fixture.detectChanges();
    };
    return { fixture, raiz, mais, abrir };
  }

  it("mostra os atalhos com o Mais por último", () => {
    const { raiz } = montar();
    const baixo = raiz.querySelector(".barra-celular__baixo")!;

    expect([...baixo.children].map((filho) => filho.textContent?.trim()))
      .toEqual(["Campanhas", "Fichas", "Mais"]);
  });

  it("o Mais traz todas as gavetas e as regras", () => {
    const { raiz, abrir } = montar();

    abrir();
    const painel = raiz.querySelector(".barra-celular__mais")!;

    expect([...painel.querySelectorAll("h2")].map((titulo) => titulo.textContent?.trim()))
      .toEqual(["Contratados", "Nina"]);
    expect(painel.textContent).toContain("Encerrar sessão");
    expect(painel.querySelector(".barra-celular__regras")?.textContent?.trim())
      .toBe("Regras 5.0.0");
  });

  it("fecha pelo Escape, devolvendo o foco, e pelo véu", () => {
    const { fixture, raiz, mais, abrir } = montar();

    abrir();
    mais.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    fixture.detectChanges();
    expect(raiz.querySelector(".barra-celular__mais")).toBeNull();
    expect(document.activeElement).toBe(mais);

    abrir();
    raiz.querySelector<HTMLElement>(".barra-celular__veu")!.click();
    fixture.detectChanges();
    expect(raiz.querySelector(".barra-celular__mais")).toBeNull();
  });
});
